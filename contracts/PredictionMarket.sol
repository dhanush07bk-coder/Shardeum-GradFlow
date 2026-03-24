// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

interface IERC20 {
    function transfer(address to, uint256 amount) external returns (bool);
    function transferFrom(address from, address to, uint256 amount) external returns (bool);
    function balanceOf(address account) external view returns (uint256);
    function allowance(address owner, address spender) external view returns (uint256);
    function approve(address spender, uint256 amount) external returns (bool);
}

contract PredictionMarket {
    IERC20 public token;
    uint256 public eventCount;

    struct EventData {
        string question;
        uint256 resolutionTime;
        string[] outcomes;
        uint256 totalPool;
        bool resolved;
        uint256 winningOutcome;
        address creator;
    }

    struct BetEntry {
        uint256 outcome;
        uint256 amount;
    }

    mapping(uint256 => EventData) public events;
    mapping(uint256 => mapping(uint256 => uint256)) public outcomePools;
    mapping(uint256 => mapping(address => BetEntry[])) public userBets;
    mapping(uint256 => mapping(address => bool)) public claimedReward;

    event EventCreated(uint256 indexed eventId, address indexed creator, string question);
    event BetPlaced(uint256 indexed eventId, address indexed bettor, uint256 outcomeIndex, uint256 amount);
    event EventResolved(uint256 indexed eventId, uint256 winningOutcome);
    event RewardClaimed(uint256 indexed eventId, address indexed user, uint256 amount);

    constructor(address tokenAddress) {
        require(tokenAddress != address(0), "PredictionMarket: token zero address");
        token = IERC20(tokenAddress);
    }

    function createEvent(string calldata question, uint256 resolutionTime, string[] calldata outcomes) external {
        require(bytes(question).length > 0, "PredictionMarket: question required");
        require(resolutionTime > block.timestamp, "PredictionMarket: resolution must be future");
        require(outcomes.length >= 2, "PredictionMarket: at least two outcomes");

        EventData storage e = events[eventCount];
        e.question = question;
        e.resolutionTime = resolutionTime;
        e.resolved = false;
        e.winningOutcome = 0;
        e.creator = msg.sender;

        for (uint256 i = 0; i < outcomes.length; i++) {
            e.outcomes.push(outcomes[i]);
        }

        emit EventCreated(eventCount, msg.sender, question);
        eventCount++;
    }

    function placeBet(uint256 eventId, uint256 outcomeIndex, uint256 amount) external {
        require(amount > 0, "PredictionMarket: amount must be > 0");
        EventData storage e = events[eventId];
        require(e.creator != address(0), "PredictionMarket: event does not exist");
        require(!e.resolved, "PredictionMarket: event resolved");
        require(block.timestamp < e.resolutionTime, "PredictionMarket: event closed");
        require(outcomeIndex < e.outcomes.length, "PredictionMarket: invalid outcome");

        require(token.transferFrom(msg.sender, address(this), amount), "PredictionMarket: token transfer failed");

        userBets[eventId][msg.sender].push(BetEntry({outcome: outcomeIndex, amount: amount}));
        outcomePools[eventId][outcomeIndex] += amount;
        e.totalPool += amount;

        emit BetPlaced(eventId, msg.sender, outcomeIndex, amount);
    }

    function resolveEvent(uint256 eventId, uint256 winningOutcome) external {
        EventData storage e = events[eventId];
        require(e.creator != address(0), "PredictionMarket: event does not exist");
        require(!e.resolved, "PredictionMarket: already resolved");
        require(msg.sender == e.creator, "PredictionMarket: only creator can resolve");
        require(block.timestamp >= e.resolutionTime, "PredictionMarket: before resolution time");
        require(winningOutcome < e.outcomes.length, "PredictionMarket: invalid outcome");

        e.resolved = true;
        e.winningOutcome = winningOutcome;

        emit EventResolved(eventId, winningOutcome);
    }

    function claimReward(uint256 eventId) external {
        EventData storage e = events[eventId];
        require(e.creator != address(0), "PredictionMarket: event does not exist");
        require(e.resolved, "PredictionMarket: not resolved yet");
        require(!claimedReward[eventId][msg.sender], "PredictionMarket: reward already claimed");

        uint256 userTotal = 0;
        BetEntry[] storage bets = userBets[eventId][msg.sender];
        for (uint256 i = 0; i < bets.length; i++) {
            if (bets[i].outcome == e.winningOutcome) {
                userTotal += bets[i].amount;
            }
        }

        require(userTotal > 0, "PredictionMarket: no winning stake");

        uint256 winningPool = outcomePools[eventId][e.winningOutcome];
        require(winningPool > 0, "PredictionMarket: no bets on winning outcome");

        uint256 payout = (e.totalPool * userTotal) / winningPool;

        claimedReward[eventId][msg.sender] = true;

        require(token.transfer(msg.sender, payout), "PredictionMarket: payout failed");
        emit RewardClaimed(eventId, msg.sender, payout);
    }

    function getEvent(uint256 eventId)
        external
        view
        returns (
            string memory question,
            uint256 resolutionTime,
            string[] memory outcomes,
            uint256 totalPool,
            bool resolved,
            uint256 winningOutcome,
            address creator
        )
    {
        EventData storage e = events[eventId];
        require(e.creator != address(0), "PredictionMarket: event does not exist");

        question = e.question;
        resolutionTime = e.resolutionTime;
        outcomes = e.outcomes;
        totalPool = e.totalPool;
        resolved = e.resolved;
        winningOutcome = e.winningOutcome;
        creator = e.creator;
    }

    function getEventCount() external view returns (uint256) {
        return eventCount;
    }

    function getUserBets(uint256 eventId, address user)
        external
        view
        returns (uint256[] memory outcomeIndices, uint256[] memory amounts)
    {
        BetEntry[] storage bets = userBets[eventId][user];
        outcomeIndices = new uint256[](bets.length);
        amounts = new uint256[](bets.length);

        for (uint256 i = 0; i < bets.length; i++) {
            outcomeIndices[i] = bets[i].outcome;
            amounts[i] = bets[i].amount;
        }
    }
}
