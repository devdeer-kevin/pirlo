/**
 * Erzeugt einen Eintrag für VORSTAND_ACCOUNTS.
 *
 * Aufruf: npm run hash-password -- benutzername
 * Das Passwort wird verdeckt abgefragt und nirgends gespeichert.
 */
import bcrypt from "bcryptjs";
import { stdin, stdout } from "node:process";

function askHidden(prompt: string): Promise<string> {
  return new Promise((resolve, reject) => {
    if (!stdin.isTTY) return reject(new Error("Bitte im Terminal ausführen."));
    stdout.write(prompt);
    stdin.setRawMode(true);
    stdin.resume();
    stdin.setEncoding("utf8");
    let value = "";
    const onData = (chunk: string) => {
      for (const char of chunk) {
        if (char === "\r" || char === "\n") {
          stdin.setRawMode(false);
          stdin.pause();
          stdin.off("data", onData);
          stdout.write("\n");
          return resolve(value);
        }
        if (char === "\u0003") process.exit(1);
        if (char === "\u007f") value = value.slice(0, -1);
        else value += char;
      }
    };
    stdin.on("data", onData);
  });
}

const name = (process.argv[2] ?? "").trim().toLowerCase();
if (!/^[a-z0-9._-]{1,40}$/.test(name)) {
  console.error("Aufruf: npm run hash-password -- benutzername (a-z, 0-9, Punkt, Strich)");
  process.exit(1);
}
const password = await askHidden("Passwort: ");
if (password.length < 12) {
  console.error("Das Passwort muss mindestens 12 Zeichen haben.");
  process.exit(1);
}
if ((await askHidden("Passwort wiederholen: ")) !== password) {
  console.error("Die Eingaben stimmen nicht überein.");
  process.exit(1);
}
console.log(`\nEintrag für VORSTAND_ACCOUNTS (mehrere mit Komma trennen):\n${name}:${await bcrypt.hash(password, 12)}`);
