// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import {Script} from "forge-std/Script.sol";
import {BatchRegistry} from "../src/BatchRegistry.sol";

contract DeployBatchRegistry is Script {
    address public registry;

    function run() external {
        vm.startBroadcast();
        BatchRegistry deployed = new BatchRegistry();
        vm.stopBroadcast();
        registry = address(deployed);
    }
}
