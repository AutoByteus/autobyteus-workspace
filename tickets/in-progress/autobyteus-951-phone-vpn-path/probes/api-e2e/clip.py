# clip.py <file>: put that file's text on my emulator's clipboard (the text is never printed).
import glob, os, sys
sys.path.insert(0, os.environ["GRPC_GEN"])
import grpc, emulator_controller_pb2 as pb, emulator_controller_pb2_grpc as rpc
token = None
for ini in glob.glob(os.path.expanduser("~/Library/Caches/TemporaryItems/avd/running/pid_*.ini")):
    values = dict(line.strip().split("=", 1) for line in open(ini) if "=" in line)
    if values.get("grpc.port") == "8580": token = values.get("grpc.token")
stub = rpc.EmulatorControllerStub(grpc.insecure_channel("127.0.0.1:8580"))
stub.setClipboard(pb.ClipData(text=open(sys.argv[1]).read()), metadata=[("authorization", "Bearer " + token)], timeout=10)
print("clipboard set")
