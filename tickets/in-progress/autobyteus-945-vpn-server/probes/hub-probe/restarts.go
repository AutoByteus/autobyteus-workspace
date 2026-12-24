// Restart recovery (REQ-007): how long after a server restart is an IDLE member
// reachable again? Measured from the server's side, in three variants:
//   plain:  the server starts with keys only;
//   saved:  the server starts with each member's last address and contacts it at once;
//   watch:  the server starts with keys only; the member checks the server every 5 s
//           and starts a new session after a failed check.
package main

import (
	"fmt"
	"net/http"
	"sort"
	"strings"
	"time"
)

func restarts() {
	run("plain", 5, false, false)
	run("saved", 20, true, false)
	run("watch", 20, false, true)
}

func run(name string, rounds int, saved, watch bool) {
	hk, bk := newKey(), newKey()
	port := freePort()
	peers := peerConf(bk, "10.90.0.3")
	h := startHub(hk, port, peers)
	b := startMember("idle", "10.90.0.3", bk, hk, port)
	_, err := b.until("http://10.90.0.1:8000/", 20*time.Second)
	must(err)
	stop := make(chan struct{})
	if watch {
		go func() {
			for {
				select {
				case <-stop:
					return
				case <-time.After(5 * time.Second):
				}
				if _, _, err := b.get("http://10.90.0.1:8000/", 2*time.Second); err != nil {
					b.dev.IpcSet("public_key=" + hk.pub + "\nremove=true\n")
					b.dev.IpcSet(fmt.Sprintf("public_key=%s\nendpoint=127.0.0.1:%d\nallowed_ip=%s\npersistent_keepalive_interval=25\n", hk.pub, port, subnet))
				}
			}
		}()
	}
	var took []float64
	late := 0
	for i := 0; i < rounds; i++ {
		time.Sleep(time.Duration(1+i%6) * time.Second)
		st, _ := h.dev.IpcGet()
		h.dev.Close()
		time.Sleep(2 * time.Second)
		conf := peers
		if saved {
			conf = strings.TrimSpace(withEndpoints(peers, st)) + "\npersistent_keepalive_interval=25\n"
		}
		h = startHub(hk, port, conf)
		s := time.Now()
		for {
			c := http.Client{Timeout: time.Second, Transport: &http.Transport{DialContext: h.net.DialContext, DisableKeepAlives: true}}
			r, err := c.Get("http://10.90.0.3:8000/")
			if err == nil {
				r.Body.Close()
				break
			}
			if time.Since(s) > 200*time.Second {
				late++
				break
			}
			time.Sleep(100 * time.Millisecond)
		}
		took = append(took, time.Since(s).Seconds())
	}
	close(stop)
	sort.Float64s(took)
	over := 0
	for _, t := range took {
		if t > 30 {
			over++
		}
	}
	fmt.Printf("%-6s %2d restarts: fastest %.1f s, median %.1f s, slowest %.1f s, over 30 s: %d, gave up at 200 s: %d\n",
		name, rounds, took[0], took[len(took)/2], took[len(took)-1], over, late)
	h.dev.Close()
	b.dev.Close()
}
