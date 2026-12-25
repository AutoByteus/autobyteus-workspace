// Throwaway probe for autobyteus-834: a userspace NFSv3 server (go-nfs) serving one folder, bound to loopback only.
// Round 2: the folder's filesystem also implements billy.Change (chmod, chtimes, chown) so SETATTR works.
package main

import (
	"bufio"
	"crypto/sha256"
	"encoding/json"
	"math"
	"strings"
	"sync"
	"log"
	"net"
	"os"
	"path/filepath"
	"time"

	"github.com/go-git/go-billy/v5"
	"github.com/go-git/go-billy/v5/osfs"
	nfs "github.com/willscott/go-nfs"
	nfshelper "github.com/willscott/go-nfs/helpers"
)

type changeFS struct {
	billy.Filesystem
	root string
}

func (c changeFS) abs(name string) string            { return filepath.Join(c.root, filepath.Clean("/"+name)) }
func (c changeFS) Chmod(name string, mode os.FileMode) error { return os.Chmod(c.abs(name), mode) }
func (c changeFS) Lchown(name string, uid, gid int) error  { return os.Lchown(c.abs(name), uid, gid) }
func (c changeFS) Chown(name string, uid, gid int) error   { return os.Chown(c.abs(name), uid, gid) }
func (c changeFS) Chtimes(name string, atime, mtime time.Time) error {
	return os.Chtimes(c.abs(name), atime, mtime)
}

// OpenFile with NFS "owner override": a file this user owns but created read-only (git's 0444 objects) may still be
// written through the open the client already holds; local filesystems allow it on the creating descriptor, NFS
// servers emulate it. Here: on EACCES for a write open of a file we own, add u+w for the open, then restore the mode.
func (c changeFS) OpenFile(name string, flag int, perm os.FileMode) (billy.File, error) {
	f, err := c.Filesystem.OpenFile(name, flag, perm)
	if err == nil || flag&(os.O_WRONLY|os.O_RDWR) == 0 || !os.IsPermission(err) {
		return f, err
	}
	info, statErr := os.Lstat(c.abs(name))
	if statErr != nil || info.Mode()&0o200 != 0 {
		return f, err
	}
	if chErr := os.Chmod(c.abs(name), info.Mode()|0o200); chErr != nil {
		return f, err
	}
	defer os.Chmod(c.abs(name), info.Mode())
	return c.Filesystem.OpenFile(name, flag, perm)
}

// stableHandler gives every path the same file handle in every process run: a hash of the path, remembered in a
// small file next to the server so a restarted server still knows the handles its clients hold (no "stale file handle").
type stableHandler struct {
	nfs.Handler
	fs   billy.Filesystem
	mu   sync.Mutex
	byID map[string][]string
	log  *os.File
}

func newStableHandler(inner nfs.Handler, fs billy.Filesystem, stateFile string) *stableHandler {
	s := &stableHandler{Handler: inner, fs: fs, byID: map[string][]string{}}
	if f, err := os.Open(stateFile); err == nil {
		scanner := bufio.NewScanner(f)
		for scanner.Scan() {
			var path []string
			if json.Unmarshal(scanner.Bytes(), &path) == nil {
				s.byID[idOf(path)] = path
			}
		}
		f.Close()
	}
	s.log, _ = os.OpenFile(stateFile, os.O_CREATE|os.O_APPEND|os.O_WRONLY, 0o600)
	return s
}

func idOf(path []string) string {
	sum := sha256.Sum256([]byte(strings.Join(path, "/")))
	return string(sum[:16])
}

func (s *stableHandler) ToHandle(_ billy.Filesystem, path []string) []byte {
	id := idOf(path)
	s.mu.Lock()
	if _, ok := s.byID[id]; !ok {
		s.byID[id] = append([]string{}, path...)
		line, _ := json.Marshal(path)
		s.log.Write(append(line, '\n'))
	}
	s.mu.Unlock()
	return []byte(id)
}

func (s *stableHandler) FromHandle(fh []byte) (billy.Filesystem, []string, error) {
	s.mu.Lock()
	path, ok := s.byID[string(fh)]
	s.mu.Unlock()
	if !ok {
		return nil, nil, &nfs.NFSStatusError{NFSStatus: nfs.NFSStatusStale}
	}
	return s.fs, path, nil
}

func (s *stableHandler) InvalidateHandle(billy.Filesystem, []byte) error { return nil }
func (s *stableHandler) HandleLimit() int                               { return math.MaxInt32 }

func main() {
	root, _ := filepath.Abs(os.Args[1])
	listener, err := net.Listen("tcp", "127.0.0.1:"+os.Args[2])
	if err != nil {
		log.Fatal(err)
	}
	fs := changeFS{Filesystem: osfs.New(root, osfs.WithBoundOS()), root: root}
	inner := nfshelper.NewCachingHandler(nfshelper.NewNullAuthHandler(fs), 4096)
	handler := newStableHandler(inner, fs, os.Args[3])
	log.Printf("serving %s on %s", root, listener.Addr())
	log.Fatal(nfs.Serve(listener, handler))
}
