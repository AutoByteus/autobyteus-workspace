// Contract probe: walks data-contract.md (C1 to C4) with real WireGuard on 127.0.0.1.
// The member keeps one connection to the server (10.94.0.1:8001) that carries joining,
// the machine list and address changes, and shows quickly that the server is gone.
package main

import (
	"bufio"
	"encoding/base32"
	"encoding/hex"
	"encoding/json"
	"errors"
	"fmt"
	"io"
	"net"
	"net/http"
	"net/netip"
	"os"
	"path/filepath"
	"sort"
	"strings"
	"sync"
	"time"

	"golang.org/x/crypto/curve25519"
	"golang.zx2c4.com/wireguard/conn"
	"golang.zx2c4.com/wireguard/device"
	"golang.zx2c4.com/wireguard/tun/netstack"
)

var (
	vpnNet  = netip.MustParsePrefix("10.94.0.0/24")
	vpnSelf = netip.MustParseAddr("10.94.0.1")
	oneTime = netip.MustParsePrefix("10.94.0.224/27") // only for unused join codes
)

type devRec struct {
	ID, Kind, Name, PublicKey, IP, Knows, LastEndpoint string
}
type srvState struct {
	Role, PrivateKey, Address string
	Port                      int
	Devices                   []*devRec
}
type joinCode struct {
	Name, ServerKey, Address, Local, Key, IP string
	Port                                     int
	Expires                                  int64
}
type invite struct {
	pub, ip, device, usedBy, answer string
	expires                         time.Time
}
type msg struct {
	Type, PublicKey, Name, ID, IP, Code, Address string   `json:",omitempty"`
	Port                                         int      `json:",omitempty"`
	Machines                                     []string `json:",omitempty"`
}

func encodeCode(c joinCode) string {
	b, _ := json.Marshal([]any{c.Name, c.ServerKey, c.Address, c.Port, c.Local, c.Key, c.IP, c.Expires})
	// Keys as raw bytes would be shorter; this measures the simple form, compact() the packed one.
	return "abvpn_" + base32.StdEncoding.WithPadding(base32.NoPadding).EncodeToString(b)
}
func packedLength(c joinCode) int { // name, 2 keys, address, port, local ip, one-time ip byte, expiry, lengths
	n := 1 + len(c.Name) + 32 + 32 + 1 + len(c.Address) + 2 + 4 + 1 + 4
	return len("abvpn_") + (n*8+4)/5
}
func decodeCode(s string) (c joinCode, err error) {
	b, err := base32.StdEncoding.WithPadding(base32.NoPadding).DecodeString(strings.TrimPrefix(s, "abvpn_"))
	if err != nil {
		return c, err
	}
	err = json.Unmarshal(b, &[]any{&c.Name, &c.ServerKey, &c.Address, &c.Port, &c.Local, &c.Key, &c.IP, &c.Expires})
	return c, err
}

// guardTun lets a one-time address reach the join port only: not the node (8000), not other members.
type guardTun struct{ *hubTun }

func (g guardTun) Write(bufs [][]byte, off int) (int, error) {
	keep := bufs[:0:0]
	for _, b := range bufs {
		p := b[off:]
		if len(p) >= 20 && p[0]>>4 == 4 {
			src, _ := netip.AddrFromSlice(p[12:16])
			dst, _ := netip.AddrFromSlice(p[16:20])
			ihl := int(p[0]&15) * 4
			if oneTime.Contains(src) && !(dst == vpnSelf && p[9] == 6 && len(p) >= ihl+4 && int(p[ihl+2])<<8|int(p[ihl+3]) == 8001) {
				continue
			}
		}
		keep = append(keep, b)
	}
	if len(keep) > 0 {
		if _, err := g.hubTun.Write(keep, off); err != nil {
			return 0, err
		}
	}
	return len(bufs), nil
}

type vpnServer struct {
	mu      sync.Mutex
	file    string
	st      srvState
	dev     *device.Device
	net     *netstack.Net
	ln      []net.Listener
	links   map[string]net.Conn // device id -> its open connection
	acks    map[string]int      // device id -> port it confirmed
	hellos  map[string]time.Time
	invites map[string]*invite // by one-time ip
	done    chan struct{}
}

func saveJSON(file string, v any) {
	b, _ := json.MarshalIndent(v, "", " ")
	must(os.WriteFile(file+".tmp", b, 0o600))
	must(os.Rename(file+".tmp", file))
}
func pubOf(priv string) string {
	b, _ := hex.DecodeString(priv)
	p, _ := curve25519.X25519(b, curve25519.Basepoint)
	return hex.EncodeToString(p)
}

// startServer always starts from the file alone, as after a crash.
func startServer(file string) *vpnServer {
	s := &vpnServer{file: file, links: map[string]net.Conn{}, acks: map[string]int{}, hellos: map[string]time.Time{}, invites: map[string]*invite{}, done: make(chan struct{})}
	b, err := os.ReadFile(file)
	must(err)
	must(json.Unmarshal(b, &s.st))
	t, n, err := netstack.CreateNetTUN([]netip.Addr{vpnSelf}, nil, 1420)
	must(err)
	s.net = n
	s.dev = device.NewDevice(guardTun{newHubTun(t, vpnSelf, vpnNet)}, conn.NewDefaultBind(), device.NewLogger(device.LogLevelSilent, ""))
	conf := fmt.Sprintf("private_key=%s\nlisten_port=%d\n", s.st.PrivateKey, s.st.Port)
	for _, d := range s.st.Devices {
		conf += s.peer(d)
	}
	must(s.dev.IpcSet(conf))
	must(s.dev.Up())
	for _, port := range []int{8000, 8001} {
		l, err := n.ListenTCP(&net.TCPAddr{Port: port})
		must(err)
		s.ln = append(s.ln, l)
	}
	go http.Serve(s.ln[0], http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		host, _, _ := net.SplitHostPort(r.RemoteAddr)
		s.mu.Lock()
		defer s.mu.Unlock()
		for _, d := range s.st.Devices {
			if d.IP == host {
				fmt.Fprintf(w, "caller %s", d.ID)
				return
			}
		}
		w.WriteHeader(404)
	}))
	go func() {
		for {
			c, err := s.ln[1].Accept()
			if err != nil {
				return
			}
			go s.serve(c)
		}
	}()
	go s.remember()
	return s
}
func (s *vpnServer) peer(d *devRec) string {
	c := fmt.Sprintf("public_key=%s\nreplace_allowed_ips=true\nallowed_ip=%s/32\n", d.PublicKey, d.IP)
	if d.LastEndpoint != "" {
		c += "endpoint=" + d.LastEndpoint + "\npersistent_keepalive_interval=25\n"
	}
	return c
}

// remember saves each device's address when it changes (once a second), so a crash keeps it.
func (s *vpnServer) remember() {
	for {
		select {
		case <-s.done:
			return
		case <-time.After(time.Second):
		}
		st, err := s.dev.IpcGet()
		if err != nil {
			return
		}
		ep, last := map[string]string{}, ""
		for _, l := range strings.Split(st, "\n") {
			if v, ok := strings.CutPrefix(l, "public_key="); ok {
				last = v
			} else if v, ok := strings.CutPrefix(l, "endpoint="); ok {
				ep[last] = v
			}
		}
		s.mu.Lock()
		changed := false
		for _, d := range s.st.Devices {
			if e := ep[d.PublicKey]; e != "" && e != d.LastEndpoint {
				d.LastEndpoint, changed = e, true
			}
		}
		if changed {
			saveJSON(s.file, s.st)
		}
		s.mu.Unlock()
	}
}
func (s *vpnServer) crash() { // no goodbye, nothing saved
	close(s.done)
	s.dev.Close()
}
func (s *vpnServer) here() string { return fmt.Sprintf("%s:%d", s.st.Address, s.st.Port) }
func (s *vpnServer) invite(deviceID, public, local string, ttl time.Duration) string {
	s.mu.Lock()
	defer s.mu.Unlock()
	k := newKey()
	ip := oneTime.Addr().Next()
	for s.invites[ip.String()] != nil {
		ip = ip.Next()
	}
	s.invites[ip.String()] = &invite{pub: k.pub, ip: ip.String(), device: deviceID, expires: time.Now().Add(ttl)}
	must(s.dev.IpcSet(fmt.Sprintf("public_key=%s\nallowed_ip=%s/32\n", k.pub, ip)))
	return encodeCode(joinCode{Name: "Home Mac", ServerKey: pubOf(s.st.PrivateKey), Address: public, Local: local, Port: s.st.Port, Key: k.priv, IP: ip.String(), Expires: time.Now().Add(ttl).Unix()})
}
func (s *vpnServer) add(kind, name, pub string) *devRec {
	used := map[string]bool{}
	for _, d := range s.st.Devices {
		used[d.IP] = true
	}
	ip := vpnSelf.Next()
	for used[ip.String()] {
		ip = ip.Next()
	}
	d := &devRec{ID: "d_" + newKey().pub[:12], Kind: kind, Name: name, PublicKey: pub, IP: ip.String(), Knows: s.here()}
	s.st.Devices = append(s.st.Devices, d)
	must(s.dev.IpcSet(s.peer(d)))
	saveJSON(s.file, s.st)
	return d
}
func (s *vpnServer) network() msg {
	m := msg{Type: "network", Address: s.st.Address, Port: s.st.Port}
	for _, d := range s.st.Devices {
		m.Machines = append(m.Machines, d.Name+"="+d.IP)
	}
	return m
}
func (s *vpnServer) serve(c net.Conn) {
	defer c.Close()
	from, _, _ := net.SplitHostPort(c.RemoteAddr().String())
	r, w := bufio.NewScanner(c), json.NewEncoder(c)
	for {
		c.SetReadDeadline(time.Now().Add(20 * time.Second))
		if !r.Scan() {
			return
		}
		var m msg
		if json.Unmarshal(r.Bytes(), &m) != nil {
			return
		}
		s.mu.Lock()
		inv := s.invites[from]
		switch {
		case inv != nil && m.Type == "join":
			if inv.usedBy != "" && inv.usedBy != m.PublicKey { // the same key may ask again: its answer got lost
				w.Encode(msg{Type: "refused", Code: "used"})
				break
			}
			if inv.usedBy == "" {
				var d *devRec
				for _, x := range s.st.Devices {
					if x.ID == inv.device {
						d = x
						s.dev.IpcSet("public_key=" + d.PublicKey + "\nremove=true\n")
						d.PublicKey, d.Knows, d.LastEndpoint = m.PublicKey, s.here(), ""
						s.dev.IpcSet(s.peer(d))
						saveJSON(s.file, s.st)
					}
				}
				if d == nil {
					d = s.add("computer", m.Name, m.PublicKey)
				}
				inv.usedBy, inv.answer = m.PublicKey, d.ID+" "+d.IP
			}
			a := strings.Fields(inv.answer)
			w.Encode(msg{Type: "joined", ID: a[0], IP: a[1]})
		case inv == nil && (m.Type == "hello" || m.Type == "ping" || m.Type == "ack"):
			for _, d := range s.st.Devices {
				if d.IP != from {
					continue
				}
				if m.Type == "hello" {
					s.links[d.ID], s.hellos[d.ID] = c, time.Now()
					w.Encode(s.network())
				} else if m.Type == "ack" {
					s.acks[d.ID] = m.Port
				} else {
					w.Encode(msg{Type: "pong"})
				}
			}
		}
		s.mu.Unlock()
	}
}

// changePort tells the connected computers, waits briefly for their answer, then moves.
func (s *vpnServer) changePort(port int) {
	s.mu.Lock()
	next := s.network()
	next.Port = port
	for _, c := range s.links {
		json.NewEncoder(c).Encode(next)
	}
	s.mu.Unlock()
	time.Sleep(time.Second)
	s.mu.Lock()
	defer s.mu.Unlock()
	s.st.Port = port
	for _, d := range s.st.Devices {
		if s.acks[d.ID] == port {
			d.Knows = s.here()
		}
	}
	saveJSON(s.file, s.st)
	must(s.dev.IpcSet(fmt.Sprintf("listen_port=%d\n", port)))
}
func (s *vpnServer) oldAddress() (names []string) {
	s.mu.Lock()
	defer s.mu.Unlock()
	for _, d := range s.st.Devices {
		if d.Knows != s.here() {
			names = append(names, d.Name)
		}
	}
	return names
}
func (s *vpnServer) remove(id string) {
	s.mu.Lock()
	defer s.mu.Unlock()
	for i, d := range s.st.Devices {
		if d.ID == id {
			must(s.dev.IpcSet("public_key=" + d.PublicKey + "\nremove=true\n"))
			s.st.Devices = append(s.st.Devices[:i:i], s.st.Devices[i+1:]...)
			saveJSON(s.file, s.st)
			return
		}
	}
}

type memState struct {
	Role, PrivateKey, IP, ID, ServerKey, Address, Local string
	Port                                                int
}
type vpnMember struct {
	st       memState
	dev      *device.Device
	net      *netstack.Net
	mu       sync.Mutex
	machines []string
	done     chan struct{}
	watch    bool
}

func tunnel(priv, ip, serverKey, endpoint string) (*device.Device, *netstack.Net) {
	t, n, err := netstack.CreateNetTUN([]netip.Addr{netip.MustParseAddr(ip)}, nil, 1420)
	must(err)
	d := device.NewDevice(t, conn.NewDefaultBind(), device.NewLogger(device.LogLevelSilent, ""))
	must(d.IpcSet(fmt.Sprintf("private_key=%s\n%s", priv, serverPeer(serverKey, endpoint))))
	must(d.Up())
	return d, n
}
func serverPeer(key, endpoint string) string {
	return fmt.Sprintf("public_key=%s\nendpoint=%s\nallowed_ip=%s\npersistent_keepalive_interval=25\n", key, endpoint, vpnNet)
}
func dialServer(n *netstack.Net, limit time.Duration) (net.Conn, error) {
	type res struct {
		c   net.Conn
		err error
	}
	ch := make(chan res, 1)
	go func() {
		c, err := n.DialTCP(&net.TCPAddr{IP: net.IP(vpnSelf.AsSlice()), Port: 8001})
		if err != nil {
			ch <- res{nil, err}
			return
		}
		ch <- res{c, nil}
	}()
	select {
	case r := <-ch:
		return r.c, r.err
	case <-time.After(limit):
		return nil, errors.New("no answer")
	}
}

// join uses a code: first the public address, then the local one.
func join(code, name string, k key) (memState, error) {
	var st memState
	c, err := decodeCode(code)
	if err != nil {
		return st, errors.New("wrong code")
	}
	if time.Now().Unix() >= c.Expires {
		return st, errors.New("expired")
	}
	for _, host := range []string{c.Address, c.Local} {
		d, n := tunnel(c.Key, c.IP, c.ServerKey, fmt.Sprintf("%s:%d", host, c.Port))
		l, err := dialServer(n, 4*time.Second)
		if err != nil {
			d.Close()
			continue
		}
		json.NewEncoder(l).Encode(msg{Type: "join", PublicKey: k.pub, Name: name})
		l.SetReadDeadline(time.Now().Add(5 * time.Second))
		var m msg
		err = json.NewDecoder(l).Decode(&m)
		d.Close()
		if err != nil {
			return st, err
		}
		if m.Type != "joined" {
			return st, errors.New(m.Code)
		}
		return memState{Role: "member", PrivateKey: k.priv, IP: m.IP, ID: m.ID, ServerKey: c.ServerKey, Address: c.Address, Local: c.Local, Port: c.Port}, nil
	}
	return st, errors.New("no answer")
}
func startVpnMember(st memState, watch bool) *vpnMember {
	m := &vpnMember{st: st, done: make(chan struct{}), watch: watch}
	m.dev, m.net = tunnel(st.PrivateKey, st.IP, st.ServerKey, fmt.Sprintf("%s:%d", st.Address, st.Port))
	l, err := m.net.ListenTCP(&net.TCPAddr{Port: 8000})
	must(err)
	go http.Serve(l, answer(st.ID))
	go m.follow()
	return m
}
func (m *vpnMember) stop() { close(m.done); m.dev.Close() }

// follow keeps the connection to the server; when it fails it starts a new WireGuard session.
func (m *vpnMember) follow() {
	for try := 0; ; try++ {
		select {
		case <-m.done:
			return
		default:
		}
		m.session()
		time.Sleep(500 * time.Millisecond)
		select {
		case <-m.done:
			return
		default:
		}
		if m.watch {
			m.mu.Lock()
			host := m.st.Address
			if try%2 == 1 {
				host = m.st.Local
			}
			ep := fmt.Sprintf("%s:%d", host, m.st.Port)
			m.mu.Unlock()
			m.dev.IpcSet("public_key=" + m.st.ServerKey + "\nremove=true\n")
			m.dev.IpcSet(serverPeer(m.st.ServerKey, ep))
		}
	}
}
func (m *vpnMember) session() {
	c, err := dialServer(m.net, 3*time.Second)
	if err != nil {
		return
	}
	defer c.Close()
	w := json.NewEncoder(c)
	w.Encode(msg{Type: "hello"})
	stop := make(chan struct{})
	defer close(stop)
	go func() {
		for {
			select {
			case <-stop:
				return
			case <-m.done:
				c.Close()
				return
			case <-time.After(3 * time.Second):
				w.Encode(msg{Type: "ping"})
			}
		}
	}()
	r := bufio.NewScanner(c)
	for {
		c.SetReadDeadline(time.Now().Add(8 * time.Second))
		if !r.Scan() {
			return
		}
		var in msg
		if json.Unmarshal(r.Bytes(), &in) != nil || in.Type != "network" {
			continue
		}
		m.mu.Lock()
		m.machines = in.Machines
		moved := in.Port != m.st.Port || in.Address != m.st.Address
		m.st.Port, m.st.Address = in.Port, in.Address
		m.mu.Unlock()
		if moved {
			w.Encode(msg{Type: "ack", Port: in.Port})
			time.Sleep(300 * time.Millisecond)
			return // follow() connects to the new address
		}
	}
}
func httpGet(n *netstack.Net, url string, wait time.Duration) (string, error) {
	c := http.Client{Timeout: wait, Transport: &http.Transport{DialContext: n.DialContext, DisableKeepAlives: true}}
	r, err := c.Get(url)
	if err != nil {
		return "", err
	}
	defer r.Body.Close()
	b, _ := io.ReadAll(r.Body)
	return string(b), nil
}
func waitGet(n *netstack.Net, url string, limit time.Duration) (time.Duration, error) {
	s := time.Now()
	for {
		_, err := httpGet(n, url, time.Second)
		if err == nil || time.Since(s) > limit {
			return time.Since(s), err
		}
		time.Sleep(100 * time.Millisecond)
	}
}
func newServerFile(dir string) string {
	f := filepath.Join(dir, "network.json")
	saveJSON(f, srvState{Role: "server", PrivateKey: newKey().priv, Address: "127.0.0.1", Port: freePort()})
	return f
}
func sec(d time.Duration) string { return d.Round(100 * time.Millisecond).String() }

func contract() {
	dir, err := os.MkdirTemp("", "vpn945-")
	must(err)
	defer os.RemoveAll(dir)
	file := newServerFile(dir)
	s := startServer(file)

	code := s.invite("", "127.0.0.1", "127.0.0.1", time.Minute)
	c, _ := decodeCode(code)
	fmt.Printf("INFO  join code: %d characters as JSON, %d packed\n", len(code), packedLength(c))

	d, n := tunnel(c.Key, c.IP, c.ServerKey, fmt.Sprintf("127.0.0.1:%d", c.Port))
	l, err := dialServer(n, 4*time.Second)
	check("an unused code reaches the join port", err == nil, errs(err))
	if err == nil {
		l.Close()
	}
	_, err = httpGet(n, "http://10.94.0.1:8000/", 3*time.Second)
	check("an unused code can't reach the node", err != nil, "")
	d.Close()

	ak := newKey()
	t0 := time.Now()
	ast, err := join(code, "Office PC", ak)
	check("a computer joins with the code", err == nil, sec(time.Since(t0))+errs(err))
	again, err := join(code, "Office PC", ak)
	check("the same computer may ask again when its answer got lost", err == nil && again.ID == ast.ID, errs(err))
	_, err = join(code, "Stranger", newKey())
	check("a used code is refused with the reason", err != nil && err.Error() == "used", errs(err))
	_, err = join(s.invite("", "127.0.0.1", "127.0.0.1", -time.Second), "Late", newKey())
	check("an expired code is refused by the joining computer itself", err != nil && err.Error() == "expired", errs(err))

	t0 = time.Now()
	bst, err := join(s.invite("", "127.0.0.9", "127.0.0.1", time.Minute), "Laptop", newKey())
	check("public address unreachable: joins by the local address", err == nil, sec(time.Since(t0))+errs(err))
	saveJSON(filepath.Join(dir, "member.json"), ast)
	a := startVpnMember(ast, true)
	b := startVpnMember(bst, true)
	_, err = waitGet(a.net, "http://10.94.0.1:8000/", 15*time.Second)
	who, _ := httpGet(a.net, "http://10.94.0.1:8000/", 3*time.Second)
	check("the server names the caller by its device id", err == nil && who == "caller "+ast.ID, errs(err))
	_, err = waitGet(a.net, "http://"+bst.IP+":8000/", 25*time.Second)
	check("one computer reaches the other", err == nil, errs(err))
	a.mu.Lock()
	check("a joined computer has the machine list", len(a.machines) >= 1, strings.Join(a.machines, ", "))
	a.mu.Unlock()

	// Phone: the server makes the key, only the code holds it.
	pk := newKey()
	s.mu.Lock()
	p := s.add("phone", "Pixel 9", pk.pub)
	s.mu.Unlock()
	raw, _ := os.ReadFile(file)
	fi, _ := os.Stat(file)
	check("the phone's private key is not in the saved file; file is 0600", !strings.Contains(string(raw), pk.priv) && fi.Mode().Perm() == 0o600, "")
	pd, pn := tunnel(pk.priv, p.IP, pubOf(s.st.PrivateKey), s.here())
	who, err = httpGet(pn, "http://10.94.0.1:8000/", 8*time.Second)
	check("the phone is known by its own key", err == nil && who == "caller "+p.ID, errs(err))
	fd, fn := tunnel(ak.priv, p.IP, pubOf(s.st.PrivateKey), s.here())
	_, err = httpGet(fn, "http://10.94.0.1:8000/", 3*time.Second)
	check("another device using the phone's address gets nothing", err != nil, "")
	fd.Close()
	pd.Close()
	b.stop()

	// Port change: A is connected, laptop and phone are off.
	time.Sleep(6 * time.Second)
	s.changePort(freePort())
	el, err := waitGet(a.net, "http://10.94.0.1:8000/", 40*time.Second)
	check("port changed: the connected computer is back by itself", err == nil, sec(el)+errs(err))
	old := s.oldAddress()
	check("exactly the others are named", strings.Join(old, ",") == "Laptop,Pixel 9", strings.Join(old, ", "))
	st2, err := join(s.invite(bst.ID, "127.0.0.1", "127.0.0.1", time.Minute), "ignored", newKey())
	check("a new code keeps id and address, and clears the mark", err == nil && st2.ID == bst.ID && st2.IP == bst.IP && len(s.oldAddress()) == 1, errs(err))

	// The joined computer restarts from its own file.
	a.stop()
	raw, _ = os.ReadFile(filepath.Join(dir, "member.json"))
	var saved memState
	must(json.Unmarshal(raw, &saved))
	saved.Port = s.st.Port
	a = startVpnMember(saved, true)
	el, err = waitGet(a.net, "http://10.94.0.1:8000/", 20*time.Second)
	check("the joined computer restarts from its file", err == nil, sec(el)+errs(err))

	s.remove(ast.ID)
	_, err = httpGet(a.net, "http://10.94.0.1:8000/", 4*time.Second)
	check("a removed computer is cut off", err != nil, "")
	a.stop()
	s.crash()
	if failed {
		os.Exit(1)
	}
}

// crashes: the server dies without saving; how long until an idle joined computer is reachable again?
func crashes(name string, rounds int, saved, watch bool) {
	dir, err := os.MkdirTemp("", "vpn945-")
	must(err)
	defer os.RemoveAll(dir)
	s := startServer(newServerFile(dir))
	st, err := join(s.invite("", "127.0.0.1", "127.0.0.1", time.Minute), "Office PC", newKey())
	must(err)
	m := startVpnMember(st, watch)
	_, err = waitGet(s.net, "http://"+st.IP+":8000/", 30*time.Second)
	must(err)
	time.Sleep(2 * time.Second)
	var took []float64
	over := 0
	for i := 0; i < rounds; i++ {
		time.Sleep(time.Duration(2+i%7) * time.Second)
		s.crash()
		time.Sleep(time.Duration(1+(i%4)*5) * time.Second) // down 1, 6, 11 or 16 s
		if !saved {
			b, _ := os.ReadFile(s.file)
			var x srvState
			json.Unmarshal(b, &x)
			for _, d := range x.Devices {
				d.LastEndpoint = ""
			}
			saveJSON(s.file, x)
		}
		s = startServer(s.file)
		el, _ := waitGet(s.net, "http://"+st.IP+":8000/", 60*time.Second)
		took = append(took, el.Seconds())
		if el > 30*time.Second {
			over++
		}
	}
	sort.Float64s(took)
	fmt.Printf("%-22s %2d crashes: fastest %.1f s, median %.1f s, slowest %.1f s, over 30 s: %d\n", name, rounds, took[0], took[len(took)/2], took[len(took)-1], over)
	m.stop()
	s.crash()
}
