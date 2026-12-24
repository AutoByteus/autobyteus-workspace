// Prototype: the file server behind a Unix socket. The first line of each connection names the client's uid and gid (every
// file is shown as owned by them) and the one mount path that is accepted. Library: go-nfs, for the prototype only.
package main

import (
	"bufio"
	"context"
	"encoding/json"
	"log"
	"net"
	"os"
	"path/filepath"
	"syscall"
	"time"

	"github.com/go-git/go-billy/v5"
	"github.com/go-git/go-billy/v5/osfs"
	nfs "github.com/willscott/go-nfs"
	nfshelper "github.com/willscott/go-nfs/helpers"
)

type opening struct {
	Uid, Gid uint32
	Token    string
}
type ownedInfo struct {
	os.FileInfo
	st syscall.Stat_t
}

func (o ownedInfo) Sys() any { return &o.st }

type shareFS struct {
	billy.Filesystem
	root string
	o    *opening
}

func (c shareFS) show(i os.FileInfo, err error) (os.FileInfo, error) {
	if err != nil {
		return i, err
	}
	st := *(i.Sys().(*syscall.Stat_t))
	st.Uid, st.Gid = c.o.Uid, c.o.Gid
	return ownedInfo{i, st}, nil
}
func (c shareFS) Stat(n string) (os.FileInfo, error)  { return c.show(c.Filesystem.Stat(n)) }
func (c shareFS) Lstat(n string) (os.FileInfo, error) { return c.show(c.Filesystem.Lstat(n)) }
func (c shareFS) ReadDir(n string) ([]os.FileInfo, error) {
	l, err := c.Filesystem.ReadDir(n)
	for i := range l {
		l[i], _ = c.show(l[i], nil)
	}
	return l, err
}
func (c shareFS) abs(n string) string                      { return filepath.Join(c.root, filepath.Clean("/"+n)) }
func (c shareFS) Chmod(n string, m os.FileMode) error       { return os.Chmod(c.abs(n), m) }
func (c shareFS) Lchown(n string, uid, gid int) error       { return nil }
func (c shareFS) Chown(n string, uid, gid int) error        { return nil }
func (c shareFS) Chtimes(n string, a, m time.Time) error    { return os.Chtimes(c.abs(n), a, m) }
func (c shareFS) OpenFile(n string, flag int, perm os.FileMode) (billy.File, error) {
	f, err := c.Filesystem.OpenFile(n, flag, perm)
	if err == nil || flag&(os.O_WRONLY|os.O_RDWR) == 0 || !os.IsPermission(err) {
		return f, err
	}
	if i, e := os.Lstat(c.abs(n)); e == nil && i.Mode()&0o200 == 0 && os.Chmod(c.abs(n), i.Mode()|0o200) == nil {
		defer os.Chmod(c.abs(n), i.Mode())
		return c.Filesystem.OpenFile(n, flag, perm)
	}
	return f, err
}

type bufConn struct {
	net.Conn
	r *bufio.Reader
	o *opening
}

func (b bufConn) Read(p []byte) (int, error) { return b.r.Read(p) }

type auth struct {
	nfs.Handler
	o  *opening
	fs billy.Filesystem
}

func (a auth) Mount(ctx context.Context, c net.Conn, r nfs.MountRequest) (nfs.MountStatus, billy.Filesystem, []nfs.AuthFlavor) {
	if string(r.Dirpath) != "/"+a.o.Token {
		return nfs.MountStatusErrAcces, nil, nil
	}
	return nfs.MountStatusOk, a.fs, []nfs.AuthFlavor{nfs.AuthFlavorUnix}
}

type oneConn struct {
	c    net.Conn
	done chan struct{}
}

func (o *oneConn) Accept() (net.Conn, error) {
	if o.c != nil {
		c := o.c
		o.c = nil
		return c, nil
	}
	<-o.done
	return nil, net.ErrClosed
}
func (o *oneConn) Close() error   { return nil }
func (o *oneConn) Addr() net.Addr { return &net.UnixAddr{} }

func main() {
	root, _ := filepath.Abs(os.Args[1])
	os.Remove(os.Args[2])
	l, err := net.Listen("unix", os.Args[2])
	if err != nil {
		log.Fatal(err)
	}
	os.Chmod(os.Args[2], 0o600)
	// One handle table for every connection, so a mount outlives a lost stream.
	who := &opening{}
	fs := shareFS{osfs.New(root, osfs.WithBoundOS()), root, who}
	base := nfshelper.NewCachingHandler(nfshelper.NewNullAuthHandler(fs), 200000)
	for {
		c, err := l.Accept()
		if err != nil {
			log.Fatal(err)
		}
		go func() {
			r := bufio.NewReader(c)
			line, err := r.ReadBytes('\n')
			o := &opening{}
			if err != nil || json.Unmarshal(line, o) != nil {
				c.Close()
				return
			}
			*who = *o
			nfs.Serve(&oneConn{bufConn{c, r, o}, make(chan struct{})}, auth{base, o, fs})
		}()
	}
}
