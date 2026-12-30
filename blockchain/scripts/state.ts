import { readFile } from "node:fs/promises";
import { network, artifacts } from "hardhat";
import {
  createWalletClient,
  custom,
  publicActions,
  type Address,
  type Hex,
} from "viem";
import { hardhat } from "viem/chains";
import { measure, recordReceipt } from "./trace.js";

const { provider } = await network.create("hardhat");
const client = createWalletClient({
  chain: hardhat,
  transport: custom({
    request: (req: Parameters<typeof provider.request>[0]) =>
      measure(req.method, () => provider.request(req)),
  }),
}).extend(publicActions);
const [account, recipient] = await client.getAddresses();
const { abi, bytecode } = await artifacts.readArtifact("Indigo");
async function confirm(hash: Hex) {
  const receipt = await measure("waitForTransactionReceipt", () =>
    client.waitForTransactionReceipt({ hash }),
  );
  recordReceipt(receipt, account, recipient);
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
    measure("balanceOf", () =>
      client.readContract({
        address,
        abi,
        functionName: "balanceOf",
        args: [user],
      }),
    );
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
      await measure(action === "mint" ? "publicMint" : "transfer", () =>
        client.writeContract({
          address,
          account,
          abi,
          functionName: action === "mint" ? "publicMint" : "transfer",
          args: action === "mint" ? [n] : [recipient, n],
        }),
      ),
    );
  }
  return state();
}
// Browser access limited to the local UI. No generic RPC or private keys exposed.
const origin = "http://127.0.0.1:3000";
const manifest: { id: number }[] = JSON.parse(
  await readFile(
    new URL("../../frontend/app/collection.json", import.meta.url),
    "utf8",
  ),
);
const uris = manifest.map(({ id }, index) => {
  if (id !== index + 1) throw Error("Unexpected collection ID");
  return origin + "/collection/" + id + ".json";
});
const nft = await artifacts.readArtifact("IndigoNFT");
async function deployCollection() {
  const receipt = await confirm(
    await client.deployContract({
      account,
      abi: nft.abi,
      bytecode: nft.bytecode as Hex,
      args: [uris],
    }),
  );
  if (!receipt.contractAddress) throw Error("Missing NFT contract");
  return receipt.contractAddress;
}
let collection = await deployCollection();
export async function tokenURI(id: number) {
  return client.readContract({
    address: collection,
    abi: nft.abi,
    functionName: "tokenURI",
    args: [BigInt(id)],
  }) as Promise<string>;
}
async function ownership() {
  return Promise.all(
    manifest.map(async ({ id }) => {
      const owner = (await measure("ownerOf", () =>
        client.readContract({
          address: collection,
          abi: nft.abi,
          functionName: "ownerOf",
          args: [BigInt(id)],
        }),
      )) as Address;
      if (owner.toLowerCase() === account.toLowerCase()) return "A";
      if (owner.toLowerCase() === recipient.toLowerCase()) return "B";
      throw Error("Unexpected owner");
    }),
  );
}
async function runCollection(action: string, id: string, from: string) {
  if (action === "reset") collection = await deployCollection();
  else if (action !== "read") {
    if (
      action !== "transfer" ||
      !manifest.some((item) => String(item.id) === id) ||
      !["A", "B"].includes(from)
    )
      throw Error();
    const [sender, to] =
      from === "A" ? [account, recipient] : [recipient, account];
    await confirm(
      await measure("safeTransferFrom", () =>
        client.writeContract({
          address: collection,
          abi: nft.abi,
          account: sender,
          functionName: "safeTransferFrom",
          args: [sender, to, BigInt(id)],
        }),
      ),
    );
  }
  return ownership();
}

export { run, runCollection, origin };
