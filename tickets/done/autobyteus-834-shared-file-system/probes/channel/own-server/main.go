// Prototype (autobyteus-834, throwaway): our own NFSv3 file server for one folder, standard library only.
package main

import (
	"bufio"
	"crypto/rand"
	"encoding/binary"
	"encoding/json"
	"errors"
	"io"
	"io/fs"
	"log"
	"net"
	"os"
	"path"
	"sync"
	"syscall"
	"time"
)

type opening struct {
	Uid, Gid uint32
	Token    string
}
type reply struct {
	done chan struct{}
	b    []byte
}
type server struct {
	*share
	boot    [8]byte
	mu2     sync.Mutex
	replies map[string]*reply
	queue   []string
	created map[uint64][8]byte
	dirty   map[uint64]string
}

// later puts a file's data on the disk within a second; the answer does not wait for it.
func (s *server) later(i uint64, p string) { s.mu2.Lock(); s.dirty[i] = p; s.mu2.Unlock() }
func (s *server) flush() {
	for range time.Tick(500 * time.Millisecond) {
		s.mu2.Lock()
		d := s.dirty
		s.dirty = map[uint64]string{}
		s.mu2.Unlock()
		for i, p := range d {
			if f, end, err := s.file(i, p, true); err == nil {
				syscall.Fsync(int(f.Fd()))
				end()
			}
		}
	}
}

func status(err error) uint32 {
	var no syscall.Errno
	switch {
	case err == nil:
		return 0
	case errors.Is(err, errStale):
		return 70
	case errors.As(err, &no):
		switch no {
		case syscall.EPERM, syscall.ENOENT, syscall.EIO, syscall.ENXIO, syscall.EACCES, syscall.EEXIST, syscall.ENODEV, syscall.ENOTDIR, syscall.EISDIR, syscall.EINVAL, syscall.EFBIG, syscall.ENOSPC, syscall.EROFS:
			return uint32(no)
		case syscall.ENAMETOOLONG:
			return 63
		case syscall.ENOTEMPTY:
			return 66
		case syscall.EDQUOT:
			return 69
		case syscall.ENOTSUP, syscall.ENOSYS:
			return 10004
		}
	case errors.Is(err, fs.ErrExist):
		return 17
	}
	return 5
}
func (s *server) attr(w *out, st fs.FileInfo, o *opening) {
	a, m, c, _ := times(sys(st))
	kind, mode := uint32(1), uint32(sys(st).Mode)&0o7777
	switch {
	case st.IsDir():
		kind = 2
	case st.Mode()&fs.ModeSymlink != 0:
		kind = 5
	}
	if ino(st) == s.rootIno {
		mode = 0o700
	}
	w.u32(kind).u32(mode).u32(uint32(sys(st).Nlink)).u32(o.Uid).u32(o.Gid).u64(uint64(st.Size())).u64(uint64(sys(st).Blocks) * 512).u64(0).u64(834).u64(ino(st))
	for _, t := range [][2]int64{a, m, c} {
		w.u32(uint32(t[0])).u32(uint32(t[1]))
	}
}
func (s *server) post(w *out, st fs.FileInfo, o *opening) {
	if st == nil {
		w.u32(0)
		return
	}
	s.attr(w.u32(1), st, o)
}

// wcc: the attributes before (size, mtime, ctime) and after.
func (s *server) wcc(w *out, before, whose fs.FileInfo, p string, o *opening) {
	if before == nil {
		w.u32(0)
	} else {
		_, m, c, _ := times(sys(before))
		w.u32(1).u64(uint64(before.Size())).u32(uint32(m[0])).u32(uint32(m[1])).u32(uint32(c[0])).u32(uint32(c[1]))
	}
	s.post(w, s.again(p, whose), o)
}

type sattr struct {
	mode, size *uint64
	a, m       *time.Time
}

func readSattr(r *in) (x sattr) {
	if r.u32() == 1 {
		v := uint64(r.u32())
		x.mode = &v
	}
	for range 2 {
		if r.u32() == 1 {
			r.u32()
		}
	}
	if r.u32() == 1 {
		v := r.u64()
		x.size = &v
	}
	for _, t := range []**time.Time{&x.a, &x.m} {
		switch r.u32() {
		case 1:
			n := time.Now()
			*t = &n
		case 2:
			n := time.Unix(int64(r.u32()), int64(r.u32()))
			*t = &n
		}
	}
	return
}
func (s *server) apply(p string, st fs.FileInfo, x sattr) error {
	link := st.Mode()&fs.ModeSymlink != 0
	if x.size != nil && !link {
		f, end, err := s.file(ino(st), p, true)
		if err != nil {
			return err
		}
		defer end()
		if err := f.Truncate(int64(*x.size)); err != nil {
			return err
		}
	}
	if x.mode != nil && !link && ino(st) != s.rootIno && uint64(sys(st).Mode)&0o7777 != *x.mode {
		if err := s.root.Chmod(p, fs.FileMode(*x.mode&0o777)); err != nil {
			return err
		}
	}
	if (x.a != nil || x.m != nil) && !link {
		a, m, _, _ := times(sys(st))
		at, mt := time.Unix(a[0], a[1]), time.Unix(m[0], m[1])
		if x.a != nil {
			at = *x.a
		}
		if x.m != nil {
			mt = *x.m
		}
		return s.root.Chtimes(p, at, mt)
	}
	return nil
}
func okName(n string) bool {
	if n == "" || n == "." || n == ".." || len(n) > 255 {
		return false
	}
	for i := range len(n) {
		if n[i] == '/' || n[i] == 0 {
			return false
		}
	}
	return true
}

// nfs answers one NFSv3 call.
func (s *server) nfs(proc uint32, r *in, w *out, o *opening) {
	w.u32(0) // the status; set at the end
	set := func(err error) bool { binary.BigEndian.PutUint32(w.b[24:], status(err)); return err != nil }
	if proc == 0 {
		w.b = w.b[:24]
		return
	}
	h := r.bytes()
	p, st, err := s.find(h)
	switch proc {
	case 1: // GETATTR
		if !set(err) {
			s.attr(w, st, o)
		}
	case 2: // SETATTR
		x := readSattr(r)
		if err == nil {
			err = s.apply(p, st, x)
		}
		set(err)
		s.wcc(w, st, st, p, o)
	case 3: // LOOKUP
		name := r.str()
		var c fs.FileInfo
		if err == nil {
			switch {
			case name == ".":
				c = st
			case name == "..":
				q := path.Dir(p)
				if q == "." {
					c, _ = s.root.Lstat(q)
					c = item{c, s.rootIno}
				} else {
					_, c, err = s.up(q)
				}
			case !okName(name):
				err = syscall.ENOENT
			default:
				if c, err = s.child(p, ino(st), name); err == nil {
					s.learn(ino(c), ino(st), name)
				}
			}
		}
		if !set(err) {
			w.bytes(s.handle(c))
			s.post(w, c, o)
		}
		s.post(w, st, o)
	case 4: // ACCESS
		want := r.u32()
		set(err)
		s.post(w, st, o)
		if err == nil {
			m, can := uint32(sys(st).Mode), uint32(0)
			if m&0o400 != 0 {
				can |= 1
			}
			if m&0o200 != 0 {
				can |= 4 | 8 | 16
			}
			if m&0o100 != 0 {
				can |= 2 | 32
			}
			w.u32(want & can)
		}
	case 5: // READLINK
		var t string
		if err == nil {
			t, err = s.root.Readlink(p)
		}
		set(err)
		s.post(w, st, o)
		if err == nil {
			w.bytes([]byte(t))
		}
	case 6: // READ
		off, n := r.u64(), min(r.u32(), 1<<20)
		b, got := make([]byte, n), 0
		if err == nil {
			f, end, e := s.file(ino(st), p, false)
			if err = e; e == nil {
				got, err = f.ReadAt(b, int64(off))
				if err == io.EOF {
					err = nil
				}
				end()
			}
		}
		set(err)
		s.post(w, st, o)
		if err == nil {
			eof := uint32(0)
			if int64(off)+int64(got) >= st.Size() {
				eof = 1
			}
			w.u32(uint32(got)).u32(eof).bytes(b[:got])
		}
	case 7, 21: // WRITE, COMMIT
		off, n, stable := r.u64(), r.u32(), uint32(2)
		var data []byte
		if proc == 7 {
			stable = r.u32()
			data = r.bytes()
		}
		if err == nil {
			f, end, e := s.file(ino(st), p, true)
			if err = e; e == nil {
				if proc == 7 {
					_, err = f.WriteAt(data, int64(off))
				}
				if err == nil && stable != 0 {
					s.later(ino(st), p)
				}
				end()
			}
		}
		set(err)
		s.wcc(w, st, st, p, o)
		if err == nil {
			if proc == 7 {
				w.u32(uint32(len(data))).u32(stable)
			}
			w.fixed(s.boot[:])
		}
		_ = n
	case 8, 9, 10: // CREATE, MKDIR, SYMLINK
		name := r.str()
		q := path.Join(p, name)
		if err == nil && !okName(name) {
			err = syscall.EINVAL
		}
		var c fs.FileInfo
		if err == nil {
			switch proc {
			case 8:
				how := r.u32()
				var x sattr
				var ver [8]byte
				if how == 2 {
					copy(ver[:], r.fixed(8))
				} else {
					x = readSattr(r)
				}
				flag, mode := os.O_RDWR|os.O_CREATE, fs.FileMode(0o644)
				if how != 0 {
					flag |= os.O_EXCL
				}
				if x.mode != nil {
					mode = fs.FileMode(*x.mode & 0o777)
				}
				var f *os.File
				f, err = s.root.OpenFile(q, flag, mode)
				if err == nil {
					if c, err = s.child(p, ino(st), name); err == nil {
						s.learn(ino(c), ino(st), name)
						s.mu.Lock()
						if s.open[ino(c)] == nil {
							s.keep(ino(c), &openFile{f: f})
						} else {
							f.Close()
						}
						s.mu.Unlock()
						if how == 2 {
							s.mu2.Lock()
							s.created[ino(c)] = ver
							s.mu2.Unlock()
						} else {
							err = s.apply(q, c, x)
						}
					}
				} else if how == 2 && errors.Is(err, fs.ErrExist) {
					if e, e2 := s.child(p, ino(st), name); e2 == nil { // the same call sent again
						s.mu2.Lock()
						if v, ok := s.created[ino(e)]; ok && v == ver {
							err = nil
						}
						s.mu2.Unlock()
					}
				}
			case 9:
				x := readSattr(r)
				mode := fs.FileMode(0o755)
				if x.mode != nil {
					mode = fs.FileMode(*x.mode & 0o777)
				}
				err = s.root.Mkdir(q, mode)
			case 10:
				readSattr(r)
				err = s.root.Symlink(r.str(), q)
			}
			if err == nil {
				if c, err = s.child(p, ino(st), name); err == nil {
					s.learn(ino(c), ino(st), name)
				}
			}
		}
		if !set(err) {
			w.u32(1).bytes(s.handle(c))
			s.post(w, c, o)
		}
		s.wcc(w, st, st, p, o)
	case 12, 13: // REMOVE, RMDIR
		name := r.str()
		q := path.Join(p, name)
		if err == nil && !okName(name) {
			err = syscall.EINVAL
		}
		if err == nil {
			var c fs.FileInfo
			if c, err = s.child(p, ino(st), name); err == nil {
				if c.IsDir() != (proc == 13) {
					err = map[bool]error{true: syscall.EISDIR, false: syscall.ENOTDIR}[c.IsDir()]
				} else if err = s.root.Remove(q); err == nil {
					s.mu.Lock()
					s.letGo(ino(c))
					s.mu.Unlock()
					s.forget(ino(st), name, ino(c))
				}
			}
		}
		set(err)
		s.wcc(w, st, st, p, o)
	case 14, 15: // RENAME, LINK
		var name string
		if proc == 14 {
			name = r.str()
		}
		p2, st2, e2 := s.find(r.bytes())
		name2 := r.str()
		if err == nil {
			err = e2
		}
		if err == nil && (!okName(name2) || proc == 14 && !okName(name)) {
			err = syscall.EINVAL
		}
		if err == nil {
			from, to := p, path.Join(p2, name2)
			if proc == 14 {
				from = path.Join(p, name)
				var c fs.FileInfo
				if c, err = s.child(p, ino(st), name); err == nil {
					over, _ := s.child(p2, ino(st2), name2)
					if err = s.root.Rename(from, to); err == nil {
						if over != nil {
							s.forget(ino(st2), name2, ino(over))
						}
						s.forget(ino(st), name, ino(c))
						s.learn(ino(c), ino(st2), name2)
						if s.byName {
							s.mu.Lock()
							s.ids[key{s.canon(ino(st2)), name2}] = s.canon(ino(c))
							s.mu.Unlock()
						}
					}
				}
			} else {
				err = s.root.Link(from, to)
			}
		}
		set(err)
		if proc == 15 {
			s.post(w, s.again(p, st), o)
		} else {
			s.wcc(w, st, st, p, o)
		}
		s.wcc(w, st2, st2, p2, o)
	case 16, 17: // READDIR, READDIRPLUS
		cookie := r.u64()
		r.fixed(8)
		limit := int(r.u32())
		if proc == 17 {
			limit = int(r.u32())
		}
		var list []listed
		if err == nil {
			list, err = s.readDir(p)
		}
		set(err)
		s.post(w, st, o)
		if err != nil {
			return
		}
		w.u64(0)
		_, up, _ := s.up(path.Dir(p))
		all := append([]listed{{1, "."}, {2, ".."}}, list...)
		for _, e := range all {
			if e.cookie <= cookie {
				continue
			}
			var c fs.FileInfo
			switch e.cookie {
			case 1:
				c = st
			case 2:
				c = up
			default:
				if c, err = s.child(p, ino(st), e.name); err != nil {
					continue
				}
				s.learn(ino(c), ino(st), e.name)
			}
			if len(w.b)-24+len(e.name)+300 > min(limit, 1<<16) {
				w.u32(0).u32(0)
				return
			}
			w.u32(1).u64(ino(c)).bytes([]byte(e.name)).u64(e.cookie)
			if proc == 17 {
				s.post(w, c, o)
				w.u32(1).bytes(s.handle(c))
			}
		}
		w.u32(0).u32(1)
	case 18: // FSSTAT
		var v syscall.Statfs_t
		if err == nil {
			err = syscall.Statfs(s.root.Name(), &v)
		}
		set(err)
		s.post(w, st, o)
		if err == nil {
			k := uint64(v.Bsize)
			w.u64(v.Blocks * k).u64(v.Bfree * k).u64(v.Bavail * k).u64(v.Files).u64(v.Ffree).u64(v.Ffree).u32(0)
		}
	case 19: // FSINFO
		set(err)
		s.post(w, st, o)
		if err == nil {
			w.u32(1 << 20).u32(1 << 18).u32(4096).u32(1 << 20).u32(1 << 18).u32(4096).u32(1 << 16).u64(1 << 53).u32(0).u32(1).u32(0x1b)
		}
	case 20: // PATHCONF
		set(err)
		s.post(w, st, o)
		if err == nil {
			w.u32(32000).u32(255).u32(1).u32(1).u32(0).u32(1)
		}
	default:
		set(syscall.ENOTSUP)
		w.u32(0).u32(0)
	}
}

func (s *server) serve(c net.Conn) {
	defer c.Close()
	r := bufio.NewReaderSize(c, 1<<20)
	line, err := r.ReadBytes('\n')
	o := &opening{}
	if err != nil || json.Unmarshal(line, o) != nil {
		return
	}
	var wm sync.Mutex
	busy := make(chan struct{}, 1024)
	for {
		var head [4]byte
		if _, err := io.ReadFull(r, head[:]); err != nil {
			return
		}
		n := binary.BigEndian.Uint32(head[:])
		if n>>31 == 0 || n&0x7fffffff > 4<<20 {
			log.Printf("bad record %x", n)
			return
		}
		b := make([]byte, n&0x7fffffff)
		if _, err := io.ReadFull(r, b); err != nil {
			return
		}
		busy <- struct{}{}
		go func() {
			defer func() { <-busy }()
			a := s.answer(&in{b: b}, o)
			if a == nil {
				return
			}
			wm.Lock()
			c.Write(append(binary.BigEndian.AppendUint32(make([]byte, 0, len(a)+4), 1<<31|uint32(len(a))), a...))
			wm.Unlock()
		}()
	}
}
func (s *server) answer(r *in, o *opening) []byte {
	xid := r.u32()
	kind, _, prog, vers, proc := r.u32(), r.u32(), r.u32(), r.u32(), r.u32()
	flavor, cred := r.u32(), r.bytes()
	r.u32()
	r.bytes()
	if r.bad || kind != 0 {
		return nil
	}
	w := &out{make([]byte, 0, 512)}
	w.u32(xid).u32(1).u32(0).u32(0).u32(0).u32(0)
	if prog == 100005 && vers == 3 {
		switch proc {
		case 1:
			if r.str() != "/"+o.Token {
				w.u32(13)
			} else {
				if s.here() != nil {
					return w.u32(5).b
				}
				_, st, _ := s.up(".")
				w.u32(0).bytes(s.handle(st)).u32(1).u32(1)
			}
		}
		return w.b
	}
	if prog != 100003 || vers != 3 || proc > 21 {
		binary.BigEndian.PutUint32(w.b[20:], 1)
		return w.b
	}
	// Only the one user of the connected computer (and its root, which mounts).
	if flavor == 1 && proc != 0 {
		c := &in{b: cred}
		c.u32()
		c.bytes()
		if u := c.u32(); u != o.Uid && u != 0 {
			return w.u32(13).u32(0).u32(0).u32(0).b
		}
	}
	// A call that changes names is answered once; the same call sent again gets the same answer.
	if proc >= 8 && proc <= 15 || proc == 2 {
		key := o.Token + string(binary.BigEndian.AppendUint32(nil, xid))
		s.mu2.Lock()
		if a := s.replies[key]; a != nil {
			s.mu2.Unlock()
			<-a.done
			return a.b
		}
		a := &reply{done: make(chan struct{})}
		s.replies[key] = a
		if s.queue = append(s.queue, key); len(s.queue) > 1024 {
			delete(s.replies, s.queue[0])
			s.queue = s.queue[1:]
		}
		s.mu2.Unlock()
		defer func() { a.b = w.b; close(a.done) }()
	}
	s.nfs(proc, r, w, o)
	return w.b
}

func main() {
	syscall.Umask(0)
	root, err := os.OpenRoot(os.Args[1])
	if err != nil {
		log.Fatal(err)
	}
	st, _ := root.Lstat(".")
	secret, err := os.ReadFile(os.Args[2] + ".secret")
	if err != nil {
		secret = make([]byte, 32)
		rand.Read(secret)
		os.WriteFile(os.Args[2]+".secret", secret, 0o600)
	}
	s := &server{share: &share{root: root, folder: os.Args[1], rootBirth: birth(st), rootIno: ino(st), byName: len(os.Args) > 3, ids: map[key]uint64{}, alias: map[uint64]uint64{}, secret: secret, at: map[uint64]entry{}, lists: map[uint64]*listing{}, open: map[uint64]*openFile{}}, replies: map[string]*reply{}, created: map[uint64][8]byte{}, dirty: map[uint64]string{}}
	go s.flush()
	rand.Read(s.boot[:])
	os.Remove(os.Args[2])
	l, err := net.Listen("unix", os.Args[2])
	if err != nil {
		log.Fatal(err)
	}
	os.Chmod(os.Args[2], 0o600)
	for {
		c, err := l.Accept()
		if err != nil {
			log.Fatal(err)
		}
		go s.serve(c)
	}
}
