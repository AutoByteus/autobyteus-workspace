// Probe (autobyteus-945): can a WireGuard server run inside an ordinary program,
// with no administrator password and no system network interface, and
//  1. let a member reach a service on the server's own computer,
//  2. pass traffic from one member to another,
//  3. add and remove a member while running,
//  4. recover after a server restart,
//  5. recover after the server's address changes?
//
// Members use the unmodified upstream wireguard-go with its netstack.
// Everything stays on 127.0.0.1. Keys live in memory and are never printed.
package main

import (
	"crypto/rand"
	"encoding/hex"
	"fmt"
	"io"
	"net"
	"net/http"
	"net/netip"
	"os"
	"strings"
	"sync/atomic"
	"time"

	"golang.org/x/crypto/curve25519"
	"golang.zx2c4.com/wireguard/conn"
	"golang.zx2c4.com/wireguard/device"
	"golang.zx2c4.com/wireguard/tun"
	"golang.zx2c4.com/wireguard/tun/netstack"
)

type key struct{ priv, pub string }

func newKey() key {
	var k [32]byte
	rand.Read(k[:])
	k[0] &= 248
	k[31] = k[31]&127 | 64
	p, _ := curve25519.X25519(k[:], curve25519.Basepoint)
	return key{hex.EncodeToString(k[:]), hex.EncodeToString(p)}
}

// hubTun passes a packet for another member back into WireGuard, which encrypts it
// for that member. Packets for the server itself go to the in-process network stack.
type hubTun struct {
	tun.Device
	self  netip.Addr
	net   netip.Prefix
	loop  chan []byte
	inner chan []byte
	done  chan struct{}
	fwd   atomic.Int64
}

func newHubTun(t tun.Device, self netip.Addr, n netip.Prefix) *hubTun {
	h := &hubTun{Device: t, self: self, net: n, loop: make(chan []byte, 4096), inner: make(chan []byte, 1024), done: make(chan struct{})}
	go func() {
		for {
			b := make([]byte, 1600)
			s := []int{0}
			n, err := t.Read([][]byte{b}, s, 0)
			if err != nil {
				return
			}
			if n > 0 {
				select {
				case h.inner <- b[:s[0]]:
				case <-h.done:
					return
				}
			}
		}
	}()
	return h
}
func (h *hubTun) Read(bufs [][]byte, sizes []int, off int) (int, error) {
	var p []byte
	select {
	case p = <-h.loop:
	case p = <-h.inner:
	case <-h.done:
		return 0, os.ErrClosed
	}
	sizes[0] = copy(bufs[0][off:], p)
	return 1, nil
}
func (h *hubTun) Write(bufs [][]byte, off int) (int, error) {
	for _, b := range bufs {
		p := b[off:]
		if len(p) >= 20 && p[0]>>4 == 4 {
			dst, _ := netip.AddrFromSlice(p[16:20])
			if dst != h.self {
				if h.net.Contains(dst) {
					select {
					case h.loop <- append([]byte(nil), p...):
						h.fwd.Add(1)
					default:
					}
				}
				continue
			}
		}
		if _, err := h.Device.Write([][]byte{b}, off); err != nil {
			return 0, err
		}
	}
	return len(bufs), nil
}
func (h *hubTun) BatchSize() int { return 1 }
func (h *hubTun) Close() error {
	select {
	case <-h.done:
	default:
		close(h.done)
	}
	return h.Device.Close()
}

type hub struct {
	dev *device.Device
	tun *hubTun
	net *netstack.Net
}

var hubIP = netip.MustParseAddr("10.90.0.1")
var subnet = netip.MustParsePrefix("10.90.0.0/24")

func peerConf(k key, ip string) string {
	return fmt.Sprintf("public_key=%s\nallowed_ip=%s/32\n", k.pub, ip)
}
func startHub(k key, port int, peers string) *hub {
	t, n, err := netstack.CreateNetTUN([]netip.Addr{hubIP}, nil, 1420)
	must(err)
	h := newHubTun(t, hubIP, subnet)
	d := device.NewDevice(h, conn.NewDefaultBind(), device.NewLogger(device.LogLevelError, "hub "))
	must(d.IpcSet(fmt.Sprintf("private_key=%s\nlisten_port=%d\n%s", k.priv, port, peers)))
	must(d.Up())
	l, err := n.ListenTCP(&net.TCPAddr{Port: 8000})
	must(err)
	go http.Serve(l, answer("server"))
	return &hub{d, h, n}
}
func answer(name string) http.Handler {
	m := http.NewServeMux()
	m.HandleFunc("/", func(w http.ResponseWriter, r *http.Request) { fmt.Fprintf(w, "%s sees caller %s", name, r.RemoteAddr) })
	m.HandleFunc("/big", func(w http.ResponseWriter, r *http.Request) {
		b := make([]byte, 1<<20)
		for i := 0; i < 200; i++ {
			w.Write(b)
		}
	})
	return m
}

type member struct {
	name string
	dev  *device.Device
	net  *netstack.Net
}

func startMember(name, ip string, k, hubKey key, port int) *member {
	t, n, err := netstack.CreateNetTUN([]netip.Addr{netip.MustParseAddr(ip)}, nil, 1420)
	must(err)
	d := device.NewDevice(t, conn.NewDefaultBind(), device.NewLogger(device.LogLevelError, name+" "))
	must(d.IpcSet(fmt.Sprintf("private_key=%s\npublic_key=%s\nendpoint=127.0.0.1:%d\nallowed_ip=%s\npersistent_keepalive_interval=25\n", k.priv, hubKey.pub, port, subnet)))
	must(d.Up())
	l, err := n.ListenTCP(&net.TCPAddr{Port: 8000})
	must(err)
	go http.Serve(l, answer(name))
	return &member{name, d, n}
}
func (m *member) get(url string, wait time.Duration) (string, int64, error) {
	c := http.Client{Timeout: wait, Transport: &http.Transport{DialContext: m.net.DialContext, DisableKeepAlives: true}}
	r, err := c.Get(url)
	if err != nil {
		return "", 0, err
	}
	defer r.Body.Close()
	if r.ContentLength >= 0 && r.ContentLength < 1000 {
		b, _ := io.ReadAll(r.Body)
		return string(b), int64(len(b)), nil
	}
	n, err := io.Copy(io.Discard, r.Body)
	return "", n, err
}
func (m *member) until(url string, limit time.Duration) (time.Duration, error) {
	s := time.Now()
	for {
		if _, _, err := m.get(url, 2*time.Second); err == nil {
			return time.Since(s), nil
		} else if time.Since(s) > limit {
			return time.Since(s), err
		}
		time.Sleep(200 * time.Millisecond)
	}
}
func must(err error) {
	if err != nil {
		fmt.Println("PROBE ERROR", err)
		os.Exit(1)
	}
}

// withEndpoints adds each member's last known address to its peer entry.
func withEndpoints(peers, state string) string {
	last, ep := "", map[string]string{}
	for _, l := range strings.Split(state, "\n") {
		if v, ok := strings.CutPrefix(l, "public_key="); ok {
			last = v
		} else if v, ok := strings.CutPrefix(l, "endpoint="); ok {
			ep[last] = v
		}
	}
	out := ""
	for _, l := range strings.Split(strings.TrimSpace(peers), "\n") {
		out += l + "\n"
		if v, ok := strings.CutPrefix(l, "public_key="); ok && ep[v] != "" {
			out += "endpoint=" + ep[v] + "\n"
		}
	}
	return out
}

var failed bool

func check(name string, ok bool, detail string) {
	r := "PASS"
	if !ok {
		r, failed = "FAIL", true
	}
	fmt.Printf("%s  %-58s %s\n", r, name, detail)
}
func freePort() int {
	c, err := net.ListenPacket("udp", "127.0.0.1:0")
	must(err)
	defer c.Close()
	return c.LocalAddr().(*net.UDPAddr).Port
}

func main() {
	if len(os.Args) > 1 && os.Args[1] == "restarts" {
		restarts()
		return
	}
	if len(os.Args) > 1 && os.Args[1] == "contract" {
		contract()
		return
	}
	if len(os.Args) > 1 && os.Args[1] == "crashes" {
		crashes("saved + watch", 20, true, true)
		crashes("watch only", 20, false, true)
		crashes("saved only", 20, true, false)
		return
	}
	before, _ := net.Interfaces()
	fmt.Printf("user id %d (0 would be administrator)\n", os.Getuid())
	hk, ak, bk, ck := newKey(), newKey(), newKey(), newKey()
	port := freePort()
	peers := peerConf(ak, "10.90.0.2") + peerConf(bk, "10.90.0.3")
	h := startHub(hk, port, peers)
	a := startMember("laptop", "10.90.0.2", ak, hk, port)
	b := startMember("desktop", "10.90.0.3", bk, hk, port)

	s, _, err := a.get("http://10.90.0.1:8000/", 10*time.Second)
	check("member reaches a service on the server's computer", err == nil, s+errs(err))
	s, _, err = a.get("http://10.90.0.3:8000/", 10*time.Second)
	check("member reaches another member through the server", err == nil && h.tun.fwd.Load() > 0, s+errs(err))
	s, _, err = b.get("http://10.90.0.2:8000/", 10*time.Second)
	check("and the other way round", err == nil, s+errs(err))
	t0 := time.Now()
	_, n, err := a.get("http://10.90.0.3:8000/big", 120*time.Second)
	el := time.Since(t0).Seconds()
	check("200 MB from member to member", err == nil && n == 200<<20, fmt.Sprintf("%.0f Mbit/s %s", float64(n)*8/1e6/el, errs(err)))

	c := startMember("phone", "10.90.0.4", ck, hk, port)
	_, _, err = c.get("http://10.90.0.1:8000/", 4*time.Second)
	check("an unknown device gets nothing", err != nil, "")
	must(h.dev.IpcSet(peerConf(ck, "10.90.0.4")))
	d, err := c.until("http://10.90.0.3:8000/", 30*time.Second)
	check("device added while running, no restart", err == nil, d.Round(time.Millisecond).String()+errs(err))
	must(h.dev.IpcSet("public_key=" + ck.pub + "\nremove=true\n"))
	_, _, err = c.get("http://10.90.0.1:8000/", 4*time.Second)
	check("device removed while running is cut off", err != nil, "")

	// Restart 1: the server forgets where its members were (plain WireGuard).
	h.dev.Close()
	time.Sleep(2 * time.Second)
	h = startHub(hk, port, peers)
	d, err = a.until("http://10.90.0.3:8000/", 200*time.Second)
	fmt.Printf("INFO  restart, server forgets addresses: quiet member back after %s%s\n", d.Round(time.Second), errs(err))

	// Restart 2: the server saves each member's last address and starts with it.
	st, _ := h.dev.IpcGet()
	h.dev.Close()
	time.Sleep(2 * time.Second)
	h = startHub(hk, port, withEndpoints(peers, st))
	d, err = a.until("http://10.90.0.3:8000/", 60*time.Second)
	check("server restart with saved addresses: members come back", err == nil && d < 15*time.Second, d.Round(time.Millisecond).String()+errs(err))

	h.dev.Close()
	newPort := freePort() // stands for a new public address
	h = startHub(hk, newPort, peers)
	d, err = a.until("http://10.90.0.1:8000/", 25*time.Second)
	check("server address changed: plain member stays cut off (known gap)", err != nil, "waited "+d.Round(time.Second).String())
	must(a.dev.IpcSet(fmt.Sprintf("public_key=%s\nupdate_only=true\nendpoint=127.0.0.1:%d\n", hk.pub, newPort)))
	d, err = a.until("http://10.90.0.1:8000/", 30*time.Second)
	check("member told the new address comes back without restart", err == nil, d.Round(time.Millisecond).String()+errs(err))

	after, _ := net.Interfaces()
	check("no network interface added to this computer", len(before) == len(after), fmt.Sprintf("%d before, %d after", len(before), len(after)))
	h.dev.Close()
	if failed {
		os.Exit(1)
	}
}
func errs(e error) string {
	if e == nil {
		return ""
	}
	return " error: " + e.Error()
}
