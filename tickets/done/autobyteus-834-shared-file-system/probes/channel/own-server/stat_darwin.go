package main

import "syscall"

func times(s *syscall.Stat_t) (a, m, c, birth [2]int64) {
	return [2]int64{s.Atimespec.Sec, s.Atimespec.Nsec}, [2]int64{s.Mtimespec.Sec, s.Mtimespec.Nsec}, [2]int64{s.Ctimespec.Sec, s.Ctimespec.Nsec}, [2]int64{s.Birthtimespec.Sec, s.Birthtimespec.Nsec}
}
