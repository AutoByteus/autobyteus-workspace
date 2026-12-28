package main

import "encoding/binary"

type in struct {
	b   []byte
	bad bool
}

func (r *in) u32() uint32 {
	if len(r.b) < 4 {
		r.bad = true
		return 0
	}
	v := binary.BigEndian.Uint32(r.b)
	r.b = r.b[4:]
	return v
}
func (r *in) u64() uint64 { h := uint64(r.u32()); return h<<32 | uint64(r.u32()) }
func (r *in) fixed(n int) []byte {
	p := (n + 3) &^ 3
	if n < 0 || len(r.b) < p {
		r.bad = true
		return make([]byte, n&0xffff)
	}
	v := r.b[:n]
	r.b = r.b[p:]
	return v
}
func (r *in) bytes() []byte { return r.fixed(int(r.u32())) }
func (r *in) str() string   { return string(r.bytes()) }

type out struct{ b []byte }

func (w *out) u32(v uint32) *out { w.b = binary.BigEndian.AppendUint32(w.b, v); return w }
func (w *out) u64(v uint64) *out { w.b = binary.BigEndian.AppendUint64(w.b, v); return w }
func (w *out) fixed(v []byte) *out {
	w.b = append(w.b, v...)
	for len(w.b)%4 != 0 {
		w.b = append(w.b, 0)
	}
	return w
}
func (w *out) bytes(v []byte) *out { return w.u32(uint32(len(v))).fixed(v) }
