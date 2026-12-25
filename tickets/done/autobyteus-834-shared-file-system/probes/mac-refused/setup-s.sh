. ~/n4/n4-lib.sh; cp ~/sr008/carrier-stand-in.mjs $T/carrier-stand-in.mjs; cp ~/mc/autobyteus-file-server ~/t/autobyteus-file-server
clean_all; start_share $T/disk --make; start_door a; link a; mount_door a $M; echo "mounted $(mounted $M)"; echo hello > $T/disk/hello.txt
