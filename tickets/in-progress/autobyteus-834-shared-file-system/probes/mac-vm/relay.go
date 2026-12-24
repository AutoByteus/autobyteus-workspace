package main

import (
	"io"
	"net"
)

// relay stands in for the node-to-node connection: listen -> target, one TCP connection each.
func relay(listen, target string) {
	l, err := net.Listen("tcp", listen)
	if err != nil {
		panic(err)
	}
	for {
		c, err := l.Accept()
		if err != nil {
			continue
		}
		go func() {
			s, err := net.Dial("tcp", target)
			if err != nil {
				c.Close()
				return
			}
			go func() { io.Copy(s, c); s.Close(); c.Close() }()
			io.Copy(c, s)
			c.Close()
			s.Close()
		}()
	}
}
