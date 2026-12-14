set -u
D=/tmp/98r5-imp-zKEmTVFz
. $D/lib
export D W
cd $W
CW=$W
run IMP-11-mutations python3 $D/mutate.py || true
echo STEP3A-DONE
