const hre = require("hardhat");
const fs = require("fs");
const path = require("path");

async function main() {
  const [deployer] = await hre.ethers.getSigners();
  const network = await hre.ethers.provider.getNetwork();

  console.log("Deploying LostLinkRegistry...");
  console.log("Network:", hre.network.name, `(chainId: ${network.chainId})`);
  console.log("Deployer:", deployer.address);

  const balance = await hre.ethers.provider.getBalance(deployer.address);
  console.log("Deployer balance:", hre.ethers.formatEther(balance), "ETH");

  const LostLinkRegistry = await hre.ethers.getContractFactory("LostLinkRegistry");
  const registry = await LostLinkRegistry.deploy();
  await registry.waitForDeployment();

  const contractAddress = await registry.getAddress();
  const deployTx = registry.deploymentTransaction();

  console.log("LostLinkRegistry deployed to:", contractAddress);
  if (deployTx) {
    console.log("Deployment tx hash:", deployTx.hash);
  }

  // Export ABI & deployment metadata for backend/frontend convenience
  const artifact = await hre.artifacts.readArtifact("LostLinkRegistry");
  const deploymentInfo = {
    network: hre.network.name,
    chainId: Number(network.chainId),
    contractAddress,
    deployer: deployer.address,
    deploymentTxHash: deployTx ? deployTx.hash : null,
    deployedAt: new Date().toISOString(),
  };

  const outDir = path.join(__dirname, "..", "deployments");
  fs.mkdirSync(outDir, { recursive: true });
  fs.writeFileSync(
    path.join(outDir, `${hre.network.name}.json`),
    JSON.stringify(deploymentInfo, null, 2)
  );

  // Sync ABI to frontend if frontend directory exists
  const frontendAbiDir = path.join(__dirname, "..", "..", "frontend", "src", "contracts");
  if (fs.existsSync(path.join(__dirname, "..", "..", "frontend", "src"))) {
    fs.mkdirSync(frontendAbiDir, { recursive: true });
    fs.writeFileSync(
      path.join(frontendAbiDir, "LostLinkRegistryABI.json"),
      JSON.stringify(artifact.abi, null, 2)
    );
    console.log("Synced ABI to frontend/src/contracts/LostLinkRegistryABI.json");
  }

  // Sync ABI to backend if backend directory exists
  const backendAbiDir = path.join(__dirname, "..", "..", "backend", "src", "contracts");
  if (fs.existsSync(path.join(__dirname, "..", "..", "backend", "src"))) {
    fs.mkdirSync(backendAbiDir, { recursive: true });
    fs.writeFileSync(
      path.join(backendAbiDir, "LostLinkRegistryABI.json"),
      JSON.stringify(artifact.abi, null, 2)
    );
    console.log("Synced ABI to backend/src/contracts/LostLinkRegistryABI.json");
  }

  // Verify on Etherscan automatically if on Sepolia with API key
  if (hre.network.name === "sepolia" && process.env.ETHERSCAN_API_KEY) {
    console.log("Waiting for 5 block confirmations before Etherscan verification...");
    if (deployTx) {
      await deployTx.wait(5);
    }
    try {
      await hre.run("verify:verify", {
        address: contractAddress,
        constructorArguments: [],
      });
      console.log("Contract verified on Sepolia Etherscan.");
    } catch (err) {
      console.log("Etherscan verification skipped/failed:", err.message);
    }
  }

  console.log("\nAdd these values to your .env files:");
  console.log(`BACKEND:  CONTRACT_ADDRESS=${contractAddress}`);
  console.log(`FRONTEND: VITE_CONTRACT_ADDRESS=${contractAddress}`);
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
