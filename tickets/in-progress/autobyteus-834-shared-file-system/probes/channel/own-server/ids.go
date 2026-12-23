package main

import (
	"crypto/rand"
	"encoding/binary"
	"io/fs"
	"os"
	"path"
	"syscall"
	"time"
)

// Some file systems (exFAT, FAT) have no lasting inode numbers. There each file gets a random number of our own when first
// seen, never used twice. It follows renames in memory; after a restart the handle brings it back, with a hash of the path.
type key struct {
	parent uint64
	name   string
}
type item struct {
	fs.FileInfo
	id uint64
}

func (s *share) id(parent uint64, name string, st fs.FileInfo) uint64 {
	if !s.byName {
		return uint64(sys(st).Ino)
	}
	s.mu.Lock()
	defer s.mu.Unlock()
	k := key{s.canon(parent), name}
	n, ok := s.ids[k]
	if !ok {
		var b [8]byte
		rand.Read(b[:])
		n = binary.LittleEndian.Uint64(b[:]) >> 1
		s.ids[k] = n
	}
	return n
}

// canon: after a restart a handle may bring back a number for a file that was already given a new one.
func (s *share) canon(i uint64) uint64 {
	if a, ok := s.alias[i]; ok {
		return a
	}
	return i
}

// adopt takes the number an earlier handle carries, for the file at this place.
func (s *share) adopt(i, parent uint64, name string) {
	if !s.byName {
		return
	}
	s.mu.Lock()
	defer s.mu.Unlock()
	k := key{s.canon(parent), name}
	if n, ok := s.ids[k]; ok && n != i {
		s.alias[i] = n
	} else {
		s.ids[k] = i
	}
}
func (s *share) child(dir string, parent uint64, name string) (fs.FileInfo, error) {
	st, err := s.root.Lstat(path.Join(dir, name))
	if err != nil {
		return nil, err
	}
	return item{st, s.id(parent, name, st)}, nil
}

// again reads the attributes of a known item once more.
func (s *share) again(p string, known fs.FileInfo) fs.FileInfo {
	st, err := s.root.Lstat(p)
	if err != nil || known == nil {
		return nil
	}
	return item{st, ino(known)}
}
func (s *share) forget(parent uint64, name string, id uint64) {
	s.mu.Lock()
	defer s.mu.Unlock()
	delete(s.ids, key{s.canon(parent), name})
	id = s.canon(id)
	if s.at[id] == (entry{s.canon(parent), name}) {
		delete(s.at, id)
	}
}

// here says whether the disk is there, and opens the folder again when it came back. A different folder is never used.
func (s *share) here() error {
	s.rootMu.Lock()
	defer s.rootMu.Unlock()
	if s.root != nil {
		if _, err := s.root.Stat("."); err == nil {
			return nil
		}
	}
	if time.Since(s.tried) < time.Second {
		return syscall.EIO
	}
	s.tried = time.Now()
	root, err := os.OpenRoot(s.folder)
	if err != nil {
		return syscall.EIO
	}
	st, err := root.Lstat(".")
	if err != nil || birth(st) != s.rootBirth {
		root.Close()
		return syscall.EIO
	}
	s.mu.Lock()
	for i := range s.open {
		s.letGo(i)
	}
	clear(s.lists)
	s.root = root
	s.mu.Unlock()
	return nil
}

// up gives a folder that is known already, by its path: the root, or a parent of something found.
func (s *share) up(p string) (string, fs.FileInfo, error) {
	st, err := s.root.Lstat(p)
	if err != nil {
		return "", nil, err
	}
	if p == "." {
		return p, item{st, s.rootIno}, nil
	}
	_, dir, err := s.up(path.Dir(p))
	if err != nil {
		return "", nil, err
	}
	return p, item{st, s.id(ino(dir), path.Base(p), st)}, nil
}
