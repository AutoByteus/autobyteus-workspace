package e2enet

// API/E2E probe (autobyteus-661 T-2), not part of the program: Tailscale's in-process test network (testcontrol, DERP,
// STUN on 127.0.0.1) served for programs in OTHER processes (the built binary). Runs only with ABN_E2E_SERVE=<dir>:
// writes <dir>/control-url and <dir>/admin-url, serves until <dir>/stop exists.
//
// Admin (loopback): POST /complete?url=<login url> | GET /nodes | POST /expire?on=1|0

import (
	"encoding/json"
	"fmt"
	"net"
	"net/http"
	"net/http/httptest"
	"os"
	"path/filepath"
	"testing"
	"time"

	"tailscale.com/tailcfg"
	"tailscale.com/tstest/integration"
	"tailscale.com/tstest/integration/testcontrol"
	"tailscale.com/types/logger"
)

func TestServeNetwork(t *testing.T) {
	dir := os.Getenv("ABN_E2E_SERVE")
	if dir == "" {
		t.Skip("ABN_E2E_SERVE not set")
	}
	control := &testcontrol.Server{
		DERPMap:          integration.RunDERPAndSTUN(t, logger.Discard, "127.0.0.1"),
		DNSConfig:        &tailcfg.DNSConfig{Proxied: true},
		MagicDNSDomain:   "tail-scale.ts.net",
		RequireAuth:      os.Getenv("ABN_E2E_AUTHKEY") == "",
		RequireAuthKey:   os.Getenv("ABN_E2E_AUTHKEY"),
		AllOnline:        os.Getenv("ABN_E2E_ONLINE") == "1",
		AllNodesSameUser: os.Getenv("ABN_E2E_SAMEUSER") == "1",
	}
	control.HTTPTestServer = httptest.NewUnstartedServer(control)
	control.HTTPTestServer.Start()
	defer control.HTTPTestServer.Close()

	admin := http.NewServeMux()
	admin.HandleFunc("/complete", func(w http.ResponseWriter, r *http.Request) {
		fmt.Fprint(w, control.CompleteAuth(r.URL.Query().Get("url")))
	})
	admin.HandleFunc("/nodes", func(w http.ResponseWriter, r *http.Request) {
		type row struct {
			Name, StableID string
			Addresses      []string
			User           int64
			Expired        bool
		}
		var rows []row
		for _, n := range control.AllNodes() {
			var addrs []string
			for _, a := range n.Addresses {
				addrs = append(addrs, a.String())
			}
			rows = append(rows, row{n.Name, string(n.StableID), addrs, int64(n.User), n.Expired})
		}
		json.NewEncoder(w).Encode(rows)
	})
	// /rename?id=<StableID>&name=<fqdn.>: the machine's DNS name, e.g. outside this tailnet's suffix (a shared-in machine
	// keeps its home tailnet's name: PoC 2a).
	admin.HandleFunc("/rename", func(w http.ResponseWriter, r *http.Request) {
		for _, n := range control.AllNodes() {
			if string(n.StableID) == r.URL.Query().Get("id") {
				changed := n.Clone()
				changed.Name = r.URL.Query().Get("name")
				control.UpdateNode(changed)
				fmt.Fprint(w, "ok")
				return
			}
		}
		http.Error(w, "no such node", 404)
	})
	// /online?on=1|0: every peer reported online (AllOnline) or not; the netmaps are pushed again.
	admin.HandleFunc("/online", func(w http.ResponseWriter, r *http.Request) {
		control.AllOnline = r.URL.Query().Get("on") == "1"
		for _, n := range control.AllNodes() {
			control.UpdateNode(n.Clone())
		}
		fmt.Fprint(w, "ok")
	})
	// /sameuser?on=1|0: machines that register from now on share one account (1) or get their own (0).
	admin.HandleFunc("/sameuser", func(w http.ResponseWriter, r *http.Request) {
		control.AllNodesSameUser = r.URL.Query().Get("on") == "1"
		fmt.Fprint(w, "ok")
	})
	admin.HandleFunc("/expire", func(w http.ResponseWriter, r *http.Request) {
		control.SetExpireAllNodes(r.URL.Query().Get("on") == "1")
		fmt.Fprint(w, "ok")
	})
	ln, err := net.Listen("tcp", "127.0.0.1:0")
	if err != nil {
		t.Fatal(err)
	}
	go http.Serve(ln, admin)
	os.WriteFile(filepath.Join(dir, "control-url"), []byte(control.HTTPTestServer.URL), 0o600)
	os.WriteFile(filepath.Join(dir, "admin-url"), []byte("http://"+ln.Addr().String()), 0o600)
	for {
		if _, err := os.Stat(filepath.Join(dir, "stop")); err == nil {
			return
		}
		time.Sleep(200 * time.Millisecond)
	}
}
