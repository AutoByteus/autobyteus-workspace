package main

import (
	"crypto/hmac"
	"crypto/sha256"
	"encoding/binary"
	"errors"
	"hash/fnv"
	"io/fs"
	"os"
	"path"
	"sort"
	"strings"
	"sync"
	"syscall"
	"time"
)

var errStale = errors.New("stale")

const maxDepth = 35

// A handle names a file for the client, also after this program restarts: MAC(8) inode(8) birth(4) depth(1), then one
// byte per folder below the root down to the file itself: a hash of that entry's inode. The map below is only a shortcut.
type entry struct {
	parent uint64
	name   string
}
type share struct {
	root      *os.Root
	folder    string
	rootBirth uint32
	rootMu    sync.Mutex
	tried     time.Time
	byName    bool
	ids       map[key]uint64
	alias     map[uint64]uint64
	rootIno   uint64
	dev       int32
	secret    []byte
	mu        sync.Mutex
	at        map[uint64]entry
	lists     map[uint64]*listing
	open      map[uint64]*openFile
	order     []uint64
}
type listing struct {
	mtime [2]int64
	names []listed
}
type listed struct {
	cookie uint64
	name   string
}
type openFile struct {
	f    *os.File
	refs int
	gone bool
}

func hash1(ino uint64) byte {
	h := fnv.New32a()
	var b [8]byte
	binary.LittleEndian.PutUint64(b[:], ino)
	h.Write(b[:])
	s := h.Sum32()
	return byte(s ^ s>>8 ^ s>>16 ^ s>>24)
}
func hash8(s string) uint64             { h := fnv.New64a(); h.Write([]byte(s)); return h.Sum64() }
func sys(i fs.FileInfo) *syscall.Stat_t { return i.Sys().(*syscall.Stat_t) }
func ino(i fs.FileInfo) uint64 {
	if it, ok := i.(item); ok {
		return it.id
	}
	return uint64(sys(i).Ino)
}
func birth(i fs.FileInfo) uint32 {
	_, _, _, b := times(sys(i))
	return uint32(hash8(string(binary.LittleEndian.AppendUint64(binary.LittleEndian.AppendUint64(nil, uint64(b[0])), uint64(b[1])))))
}
func (s *share) seal(b []byte) []byte {
	m := hmac.New(sha256.New, s.secret)
	m.Write(b)
	return append(m.Sum(nil)[:8:8], b...)
}

// pathOf follows the map up to the root.
func (s *share) pathOf(i uint64) (string, bool) {
	s.mu.Lock()
	defer s.mu.Unlock()
	var parts []string
	i = s.canon(i)
	for n := 0; i != s.rootIno; n++ {
		e, ok := s.at[i]
		if !ok || n > 4096 {
			return "", false
		}
		parts = append(parts, e.name)
		i = e.parent
	}
	for a, b := 0, len(parts)-1; a < b; a, b = a+1, b-1 {
		parts[a], parts[b] = parts[b], parts[a]
	}
	if len(parts) == 0 {
		return ".", true
	}
	return strings.Join(parts, "/"), true
}
func (s *share) learn(i, parent uint64, name string) {
	s.mu.Lock()
	s.at[s.canon(i)] = entry{s.canon(parent), name}
	s.mu.Unlock()
}
func (s *share) chain(i uint64) []byte {
	s.mu.Lock()
	defer s.mu.Unlock()
	var c []byte
	i = s.canon(i)
	for i != s.rootIno && len(c) <= 4096 {
		e, ok := s.at[i]
		if s.byName {
			c = append(c, hash1(hash8(e.name)))
		} else {
			c = append(c, hash1(i))
		}
		if !ok {
			break
		}
		i = e.parent
	}
	for a, b := 0, len(c)-1; a < b; a, b = a+1, b-1 {
		c[a], c[b] = c[b], c[a]
	}
	return c
}
func (s *share) handle(i fs.FileInfo) []byte {
	c := s.chain(ino(i))
	b := binary.BigEndian.AppendUint32(binary.BigEndian.AppendUint64(nil, ino(i)), birth(i))
	b = append(b, byte(min(len(c), 255)))
	if s.byName {
		p, _ := s.pathOf(ino(i))
		b = binary.BigEndian.AppendUint64(b, hash8(p))
	} else {
		b = append(b, make([]byte, 8)...)
	}
	return s.seal(append(b, c[:min(len(c), maxDepth)]...))
}

// find turns a handle into the current path and its attributes.
func (s *share) find(h []byte) (string, fs.FileInfo, error) {
	if len(h) < 29 || !hmac.Equal(s.seal(h[8:])[:8], h[:8]) {
		return "", nil, errStale
	}
	if err := s.here(); err != nil {
		return "", nil, err
	}
	i, b, depth, chain := binary.BigEndian.Uint64(h[8:]), binary.BigEndian.Uint32(h[16:]), int(h[20]), h[29:]
	place := binary.BigEndian.Uint64(h[21:])
	same := func(p string) fs.FileInfo {
		if st, err := s.root.Lstat(p); err == nil && (s.byName || ino(st) == i) && birth(st) == b {
			return item{st, i}
		}
		return nil
	}
	if p, ok := s.pathOf(i); ok {
		if st := same(p); st != nil {
			return p, st, nil
		}
	}
	if depth > maxDepth {
		return "", nil, errStale
	}
	// Walk down from the root, only into folders whose inode has the right byte.
	var walk func(dir string, dirIno uint64, level int) (string, fs.FileInfo)
	walk = func(dir string, dirIno uint64, level int) (string, fs.FileInfo) {
		list, err := s.readDir(dir)
		if err != nil {
			return "", nil
		}
		for _, d := range list {
			p := path.Join(dir, d.name)
			if s.byName && hash1(hash8(d.name)) != chain[level] {
				continue
			}
			st, err := s.root.Lstat(p)
			if err != nil || !s.byName && hash1(uint64(sys(st).Ino)) != chain[level] {
				continue
			}
			if level == depth-1 {
				if birth(st) == b && (s.byName && hash8(p) == place || !s.byName && uint64(sys(st).Ino) == i) {
					s.adopt(i, dirIno, d.name)
					s.learn(i, dirIno, d.name)
					return p, item{st, i}
				}
			} else if st.IsDir() {
				at := s.id(dirIno, d.name, st)
				s.learn(at, dirIno, d.name)
				if q, r := walk(p, at, level+1); r != nil {
					return q, r
				}
			}
		}
		return "", nil
	}
	if depth > 0 {
		if p, st := walk(".", s.rootIno, 0); st != nil {
			return p, st, nil
		}
	}
	return "", nil, errStale
}

// readDir lists a folder ordered by a hash of each name, so a cookie stays right while entries come and go.
func (s *share) readDir(p string) ([]listed, error) {
	st, err := s.root.Lstat(p)
	if err != nil {
		return nil, err
	}
	_, m, _, _ := times(sys(st))
	s.mu.Lock()
	l := s.lists[hash8(p)]
	s.mu.Unlock()
	if l != nil && l.mtime == m {
		return l.names, nil
	}
	f, err := s.root.Open(p)
	if err != nil {
		return nil, err
	}
	defer f.Close()
	names, err := f.Readdirnames(-1)
	if err != nil {
		return nil, err
	}
	l = &listing{m, make([]listed, len(names))}
	for i, n := range names {
		l.names[i] = listed{hash8(n)&^(1<<63) | 4, n}
	}
	sort.Slice(l.names, func(a, b int) bool { return l.names[a].cookie < l.names[b].cookie })
	for i := 1; i < len(l.names); i++ {
		if l.names[i].cookie <= l.names[i-1].cookie {
			l.names[i].cookie = l.names[i-1].cookie + 1
		}
	}
	s.mu.Lock()
	if len(s.lists) > 256 {
		clear(s.lists)
	}
	s.lists[hash8(p)] = l
	s.mu.Unlock()
	return l.names, nil
}

// file gives an open file for reading and writing, kept open for the next calls (at most 64).
func (s *share) file(i uint64, p string, write bool) (*os.File, func(), error) {
	s.mu.Lock()
	defer s.mu.Unlock()
	o := s.open[i]
	if o == nil {
		f, err := s.root.OpenFile(p, os.O_RDWR, 0)
		if os.IsPermission(err) && !write {
			f, err = s.root.OpenFile(p, os.O_RDONLY, 0)
			if err == nil {
				return f, func() { f.Close() }, nil
			}
		}
		if os.IsPermission(err) && write { // the owner of a read-only file who opened it for writing when creating it
			if st, e := s.root.Lstat(p); e == nil && s.root.Chmod(p, st.Mode().Perm()|0o200) == nil {
				f, err = s.root.OpenFile(p, os.O_RDWR, 0)
				s.root.Chmod(p, st.Mode().Perm())
			}
		}
		if err != nil {
			return nil, nil, err
		}
		o = &openFile{f: f}
		s.keep(i, o)
	}
	o.refs++
	return o.f, func() {
		s.mu.Lock()
		o.refs--
		if o.gone && o.refs == 0 {
			o.f.Close()
		}
		s.mu.Unlock()
	}, nil
}
func (s *share) keep(i uint64, o *openFile) {
	s.open[i] = o
	s.order = append(s.order, i)
	for len(s.order) > 64 {
		s.letGo(s.order[0])
	}
}
func (s *share) letGo(i uint64) {
	if o := s.open[i]; o != nil {
		delete(s.open, i)
		o.gone = true
		if o.refs == 0 {
			o.f.Close()
		}
	}
	for k, v := range s.order {
		if v == i {
			s.order = append(s.order[:k:k], s.order[k+1:]...)
			break
		}
	}
}
