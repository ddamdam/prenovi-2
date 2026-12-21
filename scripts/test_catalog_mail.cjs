// Run from the repository root. TLS and SMTP stay on loopback.
const { readFileSync, mkdtempSync, rmSync } = require("node:fs");
const path = require("node:path"),
  os = require("node:os"),
  tls = require("node:tls"),
  net = require("node:net");
const { execFileSync } = require("node:child_process");
const assert = require("node:assert/strict");
const ts = require("typescript");
const dir = mkdtempSync(path.join(os.tmpdir(), "prenovi-smtp-"));
const cert = path.join(dir, "cert.pem"),
  key = path.join(dir, "key.pem");
async function run() {
  const openssl =
    process.platform === "win32"
      ? "C:/Program Files/Git/usr/bin/openssl.exe"
      : "openssl";
  execFileSync(
    openssl,
    [
      "req",
      "-newkey",
      "rsa:2048",
      "-nodes",
      "-x509",
      "-days",
      "1",
      "-subj",
      "/CN=localhost",
      "-addext",
      "subjectAltName=IP:127.0.0.1,DNS:localhost",
      "-keyout",
      key,
      "-out",
      cert,
    ],
    { stdio: "pipe" },
  );
  const ctx = tls.createSecureContext({
    key: readFileSync(key),
    cert: readFileSync(cert),
  });
  let mail = "",
    fail = false;
  const server = net.createServer((client) => {
    client.write("220 localhost ESMTP\r\n");
    function serve(conn, secure) {
      let data = "",
        receiving = false;
      conn.on("error", () => {});
      conn.on("data", function handle(chunk) {
        data += chunk.toString();
        if (receiving) {
          if (!data.endsWith("\r\n.\r\n")) return;
          mail = data;
          data = "";
          receiving = false;
          conn.write("250 OK\r\n");
          return;
        }
        if (!data.endsWith("\r\n")) return;
        const cmd = data.trim().split(" ")[0];
        data = "";
        if (cmd === "EHLO")
          conn.write(
            "250-localhost\r\n250 " +
              (secure ? "AUTH PLAIN" : "STARTTLS") +
              "\r\n",
          );
        else if (cmd === "STARTTLS") {
          conn.removeListener("data", handle);
          conn.write("220 Ready\r\n");
          serve(
            new tls.TLSSocket(conn, { isServer: true, secureContext: ctx }),
            true,
          );
        } else if (cmd === "AUTH") conn.write("235 OK\r\n");
        else if (cmd === "DATA") {
          receiving = true;
          conn.write("354 Send\r\n");
        } else if (cmd === "QUIT") conn.end("221 Bye\r\n");
        else if (cmd === "RCPT" && fail) conn.write("550 Rejected\r\n");
        else conn.write("250 OK\r\n");
      });
    }
    serve(client, false);
  });
  await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
  try {
    const smtp = require("nodemailer");
    const env = {
      SMTP_HOST: "127.0.0.1",
      SMTP_PORT: String(server.address().port),
      SMTP_FROM: "test@example.org",
      SMTP_USER: "local",
      SMTP_PASSWORD: "local",
    };
    function load(file) {
      const api = {};
      const { outputText } = ts.transpileModule(readFileSync(file, "utf8"), {
        compilerOptions: {
          esModuleInterop: true,
          module: ts.ModuleKind.CommonJS,
          target: ts.ScriptTarget.ES2022,
        },
      });
      new Function("exports", "require", "process", outputText)(
        api,
        (id) => {
          if (id.startsWith(".")) {
            const local = path.resolve(path.dirname(file), id);
            return id.endsWith(".json") ? require(local) : load(local + ".ts");
          }
          return id === "nodemailer"
            ? {
                createTransport(opts) {
                  assert.equal(opts.host, "127.0.0.1");
                  assert(opts.requireTLS);
                  return smtp.createTransport({
                    ...opts,
                    tls: { ca: readFileSync(cert), servername: "localhost" },
                  });
                },
              }
            : require(id);
        },
        { env, cwd: () => process.cwd() },
      );
      return api;
    }
    const api = load("app/api/katalog/route.ts");
    const post = (email) =>
      api
        .POST(
          new Request("http://localhost/api/katalog/", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ email }),
          }),
        )
        .then((x) => x.status);
    assert.equal(await post("test@example.org"), 503);
    env.CATALOG_DELIVERY = "smtp";
    assert.equal(await post("invalid"), 400);
    assert.equal(await post("test@example.org,other@example.org"), 400);
    fail = true;
    assert.equal(await post("test@example.org"), 502);
    fail = false;
    assert.equal(await post("test@example.org"), 200);
    assert.equal(await post("test@example.org"), 429);
    assert.match(mail, /To: test@example.org/);
    const file = mail
      .split("filename=Katalog-Prenovi.pdf")[1]
      .split("\r\n\r\n")[1]
      .split("\r\n--")[0];
    assert(
      Buffer.from(file, "base64").equals(
        readFileSync("public/katalog-prenovi.pdf"),
      ),
    );
    console.log(
      "Local STARTTLS SMTP: attachment identical, contact validation, retries and limits OK",
    );
    const send = load("app/api/mail/route.ts").POST;
    const request = (data) =>
      send(
        new Request("http://localhost/api/mail/", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(data),
        }),
      ).then((r) => r.status);
    const config = {
      kind: "variant",
      email: "variant@example.org",
      slug: "master-120",
      code: "v1.1.1.0.1.0.1.0.0.0.0.0.1",
    };
    assert.equal(await request(config), 503);
    Object.assign(env, {
      PRENOVI_MAIL: "smtp",
      PRENOVI_SITE_URL: "https://site.example.org",
      LEADS_TO: "leads@example.org",
    });
    assert.equal(await request({ ...config, code: "invalid" }), 400);
    assert.equal(await request({ ...config, slug: "../other" }), 400);
    assert.equal(
      await request({ ...config, email: "a@example.org,b@example.org" }),
      400,
    );
    fail = true;
    assert.equal(await request(config), 502);
    fail = false;
    assert.equal(await request(config), 200);
    assert.match(mail, /To: variant@example.org/);
    assert(!mail.includes(env.LEADS_TO));
    const unpack = () => mail.replace(/=\r\n/g, "").replace(/=3D/g, "=");
    assert(
      unpack().includes(
        env.PRENOVI_SITE_URL +
          "/konfigurator/master-120/?wariant=" +
          config.code,
      ),
    );
    assert.equal(await request(config), 429);
    assert.equal(
      await request({ ...config, mailing: true, email: "optin@example.org" }),
      200,
    );
    assert.match(mail, /To: leads@example.org/);
    assert(unpack().includes("optin@example.org"));
    const plans = {
      kind: "plans",
      slug: "prenovi-87",
      name: "Anna",
      email: "plans@example.org",
      phone: "500123456",
      page: "/domy-przyszlosci/",
    };
    assert.equal(await request({ ...plans, phone: "xx" }), 400);
    assert.equal(await request(plans), 200);
    assert.match(mail, /To: leads@example.org/);
    assert(unpack().includes("/domy-przyszlosci/"));
    console.log("Configuration link, optional offers and landing enquiries OK");
  } finally {
    server.close();
  }
}
run()
  .catch((e) => {
    console.error(e.message);
    process.exitCode = 1;
  })
  .finally(() => {
    rmSync(key, { force: true });
    rmSync(cert, { force: true });
    require("node:fs").rmdirSync(dir);
  });
