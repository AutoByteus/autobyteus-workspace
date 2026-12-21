import { generateKeyPairSync, randomBytes, sign } from "node:crypto";

// The node only needs one X.509 shape: a self-signed P-256 certificate for fingerprint pinning.
// Encode its short DER fields locally so neither a native addon nor an openssl executable is needed.
const der = (tag: number, ...fields: Buffer[]): Buffer => {
  const value = Buffer.concat(fields);
  const n = value.length;
  const length = n < 128 ? [n] : n < 256 ? [0x81, n] : [0x82, n >> 8, n & 255];
  return Buffer.concat([Buffer.from([tag, ...length]), value]);
};

const sequence = (...fields: Buffer[]) => der(0x30, ...fields);
const oid = (hex: string) => der(0x06, Buffer.from(hex, "hex"));
const ecdsaSha256 = sequence(oid("2a8648ce3d040302"));
const name = sequence(der(0x31, sequence(oid("550403"), der(0x0c, Buffer.from("AutoByteus node")))));

export const selfSignedCertificate = (): string => {
  const { privateKey, publicKey } = generateKeyPairSync("ec", { namedCurve: "P-256" });
  const serial = randomBytes(16);
  serial[0] = (serial[0]! & 0x7f) | 0x40;
  const validity = sequence(der(0x17, Buffer.from("200101000000Z")), der(0x18, Buffer.from("99991231235959Z")));
  const body = sequence(
    der(0xa0, der(0x02, Buffer.from([2]))), der(0x02, serial), ecdsaSha256, name, validity, name,
    publicKey.export({ type: "spki", format: "der" }),
  );
  const signature = sign("sha256", body, privateKey);
  const certificate = sequence(body, ecdsaSha256, der(0x03, Buffer.from([0]), signature));
  const lines = certificate.toString("base64").match(/.{1,64}/g)!.join("\n");
  return `-----BEGIN CERTIFICATE-----\n${lines}\n-----END CERTIFICATE-----\n` +
    privateKey.export({ type: "pkcs8", format: "pem" });
};
