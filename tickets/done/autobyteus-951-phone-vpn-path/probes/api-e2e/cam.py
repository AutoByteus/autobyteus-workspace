# cam.py aim | show <png> : turn my emulator's virtual camera to the room's wall poster; put a picture on that poster.
import glob, os, subprocess, sys
sys.path.insert(0, os.environ["GRPC_GEN"])
import grpc, emulator_controller_pb2 as pb, emulator_controller_pb2_grpc as rpc
SERIAL = os.environ.get("ANDROID_SERIAL", "emulator-5580")
ADB = os.path.expanduser("~/Library/Android/sdk/platform-tools/adb")
if sys.argv[1] == "show":
    print(subprocess.run([ADB, "-s", SERIAL, "emu", "virtualscene-image", "wall", os.path.abspath(sys.argv[2])], capture_output=True, text=True).stdout.strip())
else:
    token = None
    for ini in glob.glob(os.path.expanduser("~/Library/Caches/TemporaryItems/avd/running/pid_*.ini")):
        values = dict(line.strip().split("=", 1) for line in open(ini) if "=" in line)
        if values.get("grpc.port") == "8580": token = values.get("grpc.token")
    stub = rpc.EmulatorControllerStub(grpc.insecure_channel("127.0.0.1:8580"))
    meta = [("authorization", "Bearer " + token)]
    for target, data in ((pb.PhysicalModelValue.ROTATION, [0.0, 195.0, 0.0]), (pb.PhysicalModelValue.POSITION, [-1.0, 0.3, 2.0])):
        stub.setPhysicalModel(pb.PhysicalModelValue(target=target, value=pb.ParameterValue(data=data)), metadata=meta, timeout=10)
    print("aimed")
