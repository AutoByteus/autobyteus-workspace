# List the session keyring's items: collection, label and attributes only (never a secret).
import json, secretstorage
conn = secretstorage.dbus_init()
out = []
for c in secretstorage.get_all_collections(conn):
    if c.is_locked():
        c.unlock()
    for i in c.get_all_items():
        out.append({"collection": c.get_label(), "label": i.get_label(), "attributes": i.get_attributes()})
print(json.dumps(out))
