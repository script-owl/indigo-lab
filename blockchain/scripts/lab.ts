import { createServer } from "node:http";
import { network, artifacts } from "hardhat";
import {
  createWalletClient,
  custom,
  publicActions,
  type Address,
  type Hex,
} from "viem";
import { hardhat } from "viem/chains";

const { provider } = await network.create("hardhat");
const client = createWalletClient({
  chain: hardhat,
  transport: custom(provider),
}).extend(publicActions);
const [account, recipient] = await client.getAddresses();
const { abi, bytecode } = await artifacts.readArtifact("Indigo");
async function confirm(hash: Hex) {
  const receipt = await client.waitForTransactionReceipt({ hash });
  if (receipt.status !== "success") throw Error("Operation failed");
  return receipt;
}
async function deploy() {
  const { contractAddress } = await confirm(
    await client.deployContract({ account, abi, bytecode: bytecode as Hex }),
  );
  if (!contractAddress) throw Error("No contract");
  return contractAddress;
}
let address: Address = await deploy();
async function state() {
  const balance = (user: Address) =>
    client.readContract({
      address,
      abi,
      functionName: "balanceOf",
      args: [user],
    });
  return {
    a: String(await balance(account)),
    b: String(await balance(recipient)),
  };
}
async function run(action: string, value: string) {
  if (action === "reset") address = await deploy();
  else if (action !== "read") {
    if (
      !["mint", "transfer"].includes(action) ||
      !/^\d{1,78}$/.test(value) ||
      BigInt(value) <= 0n
    )
      throw Error();
    const n = BigInt(value);
    if (n > 2n ** 256n - 1n) throw Error();
    await confirm(
      await client.writeContract({
        address,
        account,
        abi,
        functionName: action === "mint" ? "publicMint" : "transfer",
        args: action === "mint" ? [n] : [recipient, n],
      }),
    );
  }
  return state();
}
// Browser access limited to the local UI. No generic RPC or private keys exposed.
const origin = "http://127.0.0.1:3000";
let busy = false;
createServer(async (req, res) => {
  if (req.headers.host !== "127.0.0.1:8546" || req.headers.origin !== origin) {
    res.writeHead(403).end();
    return;
  }
  res.setHeader("Access-Control-Allow-Origin", origin);
  res.setHeader("Access-Control-Allow-Headers", "X-Indigo");
  res.setHeader("Access-Control-Allow-Methods", "POST");
  if (req.method === "OPTIONS") {
    res.writeHead(204).end();
    return;
  }
  if (busy || req.method !== "POST" || req.headers["x-indigo"] !== "1") {
    res.writeHead(409).end();
    return;
  }
  busy = true;
  try {
    const [, action, value] = (req.url ?? "").split("/");
    res.end(JSON.stringify(await run(action, value)));
  } catch {
    res.writeHead(400).end();
  } finally {
    busy = false;
  }
}).listen(8546, "127.0.0.1", () => console.log("Indigo local ready"));
