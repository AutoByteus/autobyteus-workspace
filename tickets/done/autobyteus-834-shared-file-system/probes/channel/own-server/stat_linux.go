package main

import "syscall"

func times(s *syscall.Stat_t) (a, m, c, birth [2]int64) {
	return [2]int64{int64(s.Atim.Sec), int64(s.Atim.Nsec)}, [2]int64{int64(s.Mtim.Sec), int64(s.Mtim.Nsec)}, [2]int64{int64(s.Ctim.Sec), int64(s.Ctim.Nsec)}, [2]int64{} // the prototype leaves the birth time out on Linux
}
