package main

import (
	"os"
	"os/exec"
)

// Stands in for the AutoByteus app: macOS judges what it starts as this app's work.
func main() {
	log, _ := os.OpenFile("/Users/admin/mc/app.log", os.O_CREATE|os.O_APPEND|os.O_WRONLY, 0o644)
	c := exec.Command("/bin/bash", "/Users/admin/mc/app.sh")
	c.Stdout, c.Stderr = log, log
	c.Run()
}
