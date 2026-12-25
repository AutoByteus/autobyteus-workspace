. ~/p/lib.sh; pkill usernfs; sleep 1; bg ~/p/usernfs ~/share 20490; sleep 1; bg ~/p/usernfs relay 127.0.0.1:20491 127.0.0.1:20490; bg ~/p/usernfs relay 0.0.0.0:20500 127.0.0.1:20490; sleep 1
