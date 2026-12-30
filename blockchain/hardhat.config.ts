import { defineConfig } from "hardhat/config";
export default defineConfig({
  paths: { tests: { solidity: "./test" } },
  solidity: "0.8.30",
  defaultNetwork: "hardhat",
  networks: { hardhat: { type: "edr-simulated", chainId: 31337 } },
});
