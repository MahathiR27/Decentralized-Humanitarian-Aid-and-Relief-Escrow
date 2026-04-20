// requiring the contract
var Contract = artifacts.require("./HumanAidContract.sol");

// exporting as module 
module.exports = function(deployer) {
  deployer.deploy(Contract);
  };
