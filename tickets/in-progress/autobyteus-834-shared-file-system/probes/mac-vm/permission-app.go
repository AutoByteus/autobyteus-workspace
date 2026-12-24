package main

import (
	"fmt"
	"os"
	"time"
)

// Stands in for the AutoByteus app: tries to use the external disk (b) and the shared network folder (n) every 3 seconds.
func main() {
	log, _ := os.OpenFile("/Users/admin/p/app.log", os.O_CREATE|os.O_APPEND|os.O_WRONLY, 0o644)
	fmt.Fprintln(log, "start", os.Getpid())
	last := map[string]string{}
	for {
		for _, d := range os.Args[1:] {
			t := time.Now()
			_, e1 := os.ReadDir(d)
			e2 := os.WriteFile(d+"/app-write.txt", []byte("x"), 0o644)
			s := fmt.Sprintf("%s read=%v write=%v", d, e1, e2)
			if last[d] != s {
				fmt.Fprintf(log, "%s %s (waited %.1fs)\n", time.Now().Format("15:04:05"), s, time.Since(t).Seconds())
				last[d] = s
			}
		}
		time.Sleep(3 * time.Second)
	}
}
