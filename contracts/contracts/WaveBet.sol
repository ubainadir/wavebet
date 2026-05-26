// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;
contract WaveBet {
  struct Market { string question; uint256 yesPool; uint256 noPool; uint256 endsAt; uint8 result; bool resolved; address creator; }
  Market[] public markets;
  mapping(uint256 => mapping(address => uint256)) public yesBets;
  mapping(uint256 => mapping(address => uint256)) public noBets;
  mapping(uint256 => mapping(address => bool)) public claimed;
  address public admin;
  event MarketCreated(uint256 indexed id, string question);
  event BetPlaced(uint256 indexed id, address bettor, bool yes, uint256 amount);
  event Resolved(uint256 indexed id, uint8 result);
  constructor() { admin = msg.sender; }
  function create(string calldata question, uint256 duration) external returns (uint256) {
    uint256 id = markets.length;
    markets.push(Market(question, 0, 0, block.timestamp + duration, 0, false, msg.sender));
    emit MarketCreated(id, question); return id;
  }
  function bet(uint256 id, bool yes) external payable {
    Market storage m = markets[id];
    require(!m.resolved && block.timestamp < m.endsAt && msg.value > 0, "invalid");
    if (yes) { yesBets[id][msg.sender] += msg.value; m.yesPool += msg.value; }
    else { noBets[id][msg.sender] += msg.value; m.noPool += msg.value; }
    emit BetPlaced(id, msg.sender, yes, msg.value);
  }
  function resolve(uint256 id, uint8 result) external {
    require(msg.sender == admin && !markets[id].resolved); markets[id].resolved = true; markets[id].result = result; emit Resolved(id, result);
  }
  function claim(uint256 id) external {
    Market storage m = markets[id];
    require(m.resolved && !claimed[id][msg.sender]); claimed[id][msg.sender] = true;
    uint256 total = m.yesPool + m.noPool; uint256 payout;
    if (m.result == 1 && yesBets[id][msg.sender] > 0) payout = (yesBets[id][msg.sender] * total) / m.yesPool;
    else if (m.result == 2 && noBets[id][msg.sender] > 0) payout = (noBets[id][msg.sender] * total) / m.noPool;
    require(payout > 0); payable(msg.sender).transfer(payout);
  }
  function totalMarkets() external view returns (uint256) { return markets.length; }
}