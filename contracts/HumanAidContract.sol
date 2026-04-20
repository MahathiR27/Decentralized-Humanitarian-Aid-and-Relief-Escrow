//SPDX-License-Identifier: MIT
pragma solidity >=0.7.0 <0.9.0;

contract HumanAidContract {
    enum roles {
        UN_Arbiter,
        Donor,
        Relief_Agency
    }

    enum missionStatus {
        Pending,
        In_Transit,
        Delivered,
        Disputed,
        Resolved
    }

    struct User {
        string name;
        roles role;
        address walletAddress;
        uint256 reputationScore;
        bool isRegistered;
    }

    struct Pledge {
        address agency;
        uint256 bidAmount;
        bool active;
    }

    struct Mission {
        uint256 missionId;
        string category;
        uint256 maxBudget;
        string region;
        missionStatus status;
        address donor;
        address selectedAgency;
        uint256 selectedBidAmount;
        bool delivered;
        bool donorApproved;
        Pledge[] pledges;
    }

    address public unArbiter;
    uint256 public nextMissionId = 1;
    uint256 public totalFees = 0;

    mapping(address => User) public users;
    mapping(uint256 => Mission) public missions;
    mapping(address => bool) public registeredAddresses;

    mapping(address => uint256[]) public donorMissions;
    mapping(address => uint256[]) public agencyMissions;

    ///////////////////////////////////////////// EVENTS FOR BLOCKCHAIN STRUCT /////////////////////////////////////////////////

    event userRegistered(
        address indexed wallet, 
        string name, 
        roles role
    );

    event missionPosted(
        uint256 indexed missionId,
        address indexed donor,
        string category,
        uint256 maxBudget
    );

    event pledgeSubmitted(
        uint256 indexed missionId,
        address indexed agency,
        uint256 bidAmount
    );

    event missionFunded(
        uint256 indexed missionId,
        address indexed selectedAgency,
        uint256 amount
    );

    event deliveryCompleted(
        uint256 indexed missionId, 
        address indexed agency
    );

    event deliveryApproved(
        uint256 indexed missionId,
        address indexed donor
    );

    event payoutProcessed(
        uint256 indexed missionId,
        address indexed agency,
        uint256 amount,
        uint256 fee
    );

    event missionDisputed(
        uint256 indexed missionId, 
        address indexed donor
    );

    event disputedResolved(
        uint256 indexed missionId,
        bool agencyFault,
        address indexed arbiter
    );

    event feesWithdrawn(
        address indexed arbiter, 
        uint256 amount
    );

    ///////////////////////////////////////////// MODIFIER FOR FUNCTIONS /////////////////////////////////////////////////

    modifier onlyRegistered() {
        require(users[msg.sender].isRegistered, "User must be registered");
        _;
    }

    modifier onlyRole(roles _role) {
        require(users[msg.sender].role == _role, "Permission Denied");
        _;
    }

    modifier onlyArbiter() {
        require(msg.sender == unArbiter,"Only UN Arbiter can perform this action");
        _;
    }

    modifier missionExists(uint256 _missionId) {
        require(_missionId < nextMissionId && _missionId > 0,"Mission does not exist");
        _;
    }

    modifier requireMissionStatus(uint256 _missionId, missionStatus _status) {
        require(missions[_missionId].status == _status,"Invalid mission status");
        _;
    }

    ///////////////////////////////////////////// INIT /////////////////////////////////////////////////
    constructor() {
        unArbiter = msg.sender;

        users[msg.sender] = User({
            name: "UN Arbiter",
            role: roles.UN_Arbiter,
            walletAddress: msg.sender,
            reputationScore: 6767,
            isRegistered: true
        });

        registeredAddresses[msg.sender] = true;
        emit userRegistered(msg.sender, "UN Arbiter", roles.UN_Arbiter);
    }

    ///////////////////////////////////////////// REGISTER /////////////////////////////////////////////////
    function registerUser(string memory _name, roles _role) external {
        require(!registeredAddresses[msg.sender],"Wallet address already registered");
        require(_role != roles.UN_Arbiter, "Cannot register as UN Arbiter");
        require(bytes(_name).length > 0, "Name cannot be empty");

        uint256 initialReputation = (_role == roles.Relief_Agency) ? 100 : 0;

        users[msg.sender] = User({
            name: _name,
            role: _role,
            walletAddress: msg.sender,
            reputationScore: initialReputation,
            isRegistered: true
        });

        registeredAddresses[msg.sender] = true;
        emit userRegistered(msg.sender, _name, _role);
    }
    ///////////////////////////////////////////// POST_MISSION /////////////////////////////////////////////////
    function postMission(string memory _category,uint256 _maxBudget,string memory _region) external 
        onlyRegistered 
        onlyRole(roles.Donor) {
            
        require(bytes(_category).length > 0, "Category cannot be empty");
        require(bytes(_region).length > 0, "Region cannot be empty");
        require(_maxBudget > 0, "Max budget must be greater than 0");

        Mission storage mission = missions[nextMissionId];

        mission.missionId = nextMissionId;
        mission.category = _category;
        mission.maxBudget = _maxBudget;
        mission.region = _region;
        mission.status = missionStatus.Pending;

        mission.donor = msg.sender;
        mission.selectedAgency = address(0);
        mission.selectedBidAmount = 0;
        mission.delivered = false;
        mission.donorApproved = false;

        donorMissions[msg.sender].push(nextMissionId);
        emit missionPosted(nextMissionId, msg.sender, _category, _maxBudget);
        nextMissionId++;
    }
    ///////////////////////////////////////////// SUBMIT_PLEDGE /////////////////////////////////////////////////

    function submitPledge(uint256 _missionId,uint256 _bidAmount) external
        onlyRegistered
        onlyRole(roles.Relief_Agency)
        missionExists(_missionId)
        requireMissionStatus(_missionId, missionStatus.Pending){
            
        require(users[msg.sender].reputationScore >= 40,"Reputation too low to pledge");
        require(_bidAmount > 0, "Bid amount must be greater than 0");
        require(_bidAmount <= missions[_missionId].maxBudget,"Bid exceeds maximum budget");

        Mission storage mission = missions[_missionId];

        for (uint i = 0; i < mission.pledges.length; i++) {
            require(mission.pledges[i].agency != msg.sender,"Agency already has a pledge for this mission");
        }

        mission.pledges.push(
            Pledge({agency: msg.sender, bidAmount: _bidAmount, active: true})
        );

        emit pledgeSubmitted(_missionId, msg.sender, _bidAmount);
    }
    ///////////////////////////////////////////// FUND_MISSION /////////////////////////////////////////////////

    function fundMission(uint256 _missionId,address _agencyAddress) external payable
        onlyRegistered
        missionExists(_missionId)
        requireMissionStatus(_missionId, missionStatus.Pending){

        Mission storage mission = missions[_missionId];

        require(mission.donor == msg.sender, "Only mission donor can fund");

        uint256 selectedPledgeAmount = 0;
        bool pledgeFound = false;

        for (uint i = 0; i < mission.pledges.length; i++) {
            if (mission.pledges[i].agency == _agencyAddress && mission.pledges[i].active) 
                {
                selectedPledgeAmount = mission.pledges[i].bidAmount;
                pledgeFound = true;
                break;
                }
        }

        require(pledgeFound, "No active pledge found from selected agency");
        require(msg.value >= selectedPledgeAmount, "Insufficient funds sent");

        if (msg.value > selectedPledgeAmount) {
            uint256 excess = msg.value - selectedPledgeAmount;
            (bool success, ) = payable(msg.sender).call{value: excess}("");
            require(success, "Excess refund failed");
        }

        mission.status = missionStatus.In_Transit;
        mission.selectedAgency = _agencyAddress;
        mission.selectedBidAmount = selectedPledgeAmount;

        for (uint i = 0; i < mission.pledges.length; i++) {
            mission.pledges[i].active = false;
        }

        agencyMissions[_agencyAddress].push(_missionId);
        emit missionFunded(_missionId, _agencyAddress, selectedPledgeAmount);
    }
    ///////////////////////////////////////////// COMPLETE_DELIVERY /////////////////////////////////////////////////

    function completeDelivery(uint256 _missionId) external
        onlyRegistered
        missionExists(_missionId)
        requireMissionStatus(_missionId, missionStatus.In_Transit){

        Mission storage mission = missions[_missionId];

        require( mission.selectedAgency == msg.sender, "Only selected agency can complete delivery");
        require(!mission.delivered, "Delivery already completed");

        mission.delivered = true;
        emit deliveryCompleted(_missionId, msg.sender);
    }
    ///////////////////////////////////////////// APPROVE_DELIVERY /////////////////////////////////////////////////

    function approveDelivery(uint256 _missionId) external
        onlyRegistered
        missionExists(_missionId)
        requireMissionStatus(_missionId, missionStatus.In_Transit){

        Mission storage mission = missions[_missionId];
        
        require(mission.donor == msg.sender, "Only mission donor can approve");
        require(mission.delivered, "Agency has not completed delivery yet");
        require(!mission.donorApproved, "Delivery already approved");

        mission.donorApproved = true;
        mission.status = missionStatus.Delivered;

        _processPayout(_missionId);
        users[mission.selectedAgency].reputationScore += 15;
        emit deliveryApproved(_missionId, msg.sender);
    }
    ///////////////////////////////////////////// PROCESS_PAYOUT /////////////////////////////////////////////////

    function _processPayout(uint256 _missionId) internal {

        Mission storage mission = missions[_missionId];

        uint256 totalAmount = mission.selectedBidAmount;
        uint256 fee;

        if (totalAmount < 2 ether) {
            fee = (totalAmount * 2) / 100;
        } else {
            fee = (totalAmount * 1) / 100;
        }

        uint256 payoutAmount = totalAmount - fee;
        totalFees += fee;

        (bool success, ) = payable(mission.selectedAgency).call{value: payoutAmount}("");
        require(success, "Payout transfer failed");

        emit payoutProcessed(_missionId, mission.selectedAgency, payoutAmount, fee);
    }
    ///////////////////////////////////////////// DISPUTE_DELIVERY /////////////////////////////////////////////////

    function disputeMission(uint256 _missionId) external
        onlyRegistered
        missionExists(_missionId)
        requireMissionStatus(_missionId, missionStatus.In_Transit){

        Mission storage mission = missions[_missionId];

        require(mission.donor == msg.sender, "Only mission donor can dispute");

        mission.status = missionStatus.Disputed;
        emit missionDisputed(_missionId, msg.sender);
    }

    ///////////////////////////////////////////// RESOLVE_DISPUTE /////////////////////////////////////////////////

    function resolveDispute(uint256 _missionId, bool _agencyFault) external
        onlyArbiter
        missionExists(_missionId)
        requireMissionStatus(_missionId, missionStatus.Disputed){

        Mission storage mission = missions[_missionId];
        mission.status = missionStatus.Resolved;

        if (_agencyFault) {
            (bool success, ) = payable(mission.donor).call{value: mission.selectedBidAmount}("");
            require(success, "Dispute refund failed");

            if (users[mission.selectedAgency].reputationScore >= 30) {
                users[mission.selectedAgency].reputationScore -= 30;} 
            else {
                users[mission.selectedAgency].reputationScore = 0;
            }
        } 
        else {
            _processPayout(_missionId);
        }

        emit disputedResolved(_missionId, _agencyFault, msg.sender);
    }

    ///////////////////////////////////////////// RESOLVE_DISPUTE /////////////////////////////////////////////////

    function unWithdraw() external 
        onlyArbiter {
            
        uint256 amount = totalFees;

        totalFees = 0;

        (bool success, ) = payable(unArbiter).call{value: amount}("");
        require(success, "Free transfer failed");

        emit feesWithdrawn(unArbiter, amount);
    }

    ///////////////////////////////////////////// GET_MISSION_INFO /////////////////////////////////////////////////

    function getMissionInfo(uint256 _missionId) external view
        missionExists(_missionId)
        returns (   string memory category,
                    uint256 maxBudget,
                    string memory region,
                    missionStatus status,
                    address donor,
                    address selectedAgency,
                    uint256 selectedBidAmount,
                    bool delivered,
                    bool donorApproved
                ){

        Mission memory mission = missions[_missionId];

        return (
            mission.category,
            mission.maxBudget,
            mission.region,
            mission.status,
            mission.donor,
            mission.selectedAgency,
            mission.selectedBidAmount,
            mission.delivered,
            mission.donorApproved
        );
    }
    ///////////////////////////////////////////// GET_MISSION_PLEDGES /////////////////////////////////////////////////

    function getMissionPledges(uint256 _missionId) external view
        missionExists(_missionId)
        returns (   address[] memory agencies,
                    uint256[] memory bidAmounts,
                    bool[] memory activeStatus
                ){

        Mission storage mission = missions[_missionId];

        uint256 pledgeCount = mission.pledges.length;

        agencies = new address[](pledgeCount);
        bidAmounts = new uint256[](pledgeCount);
        activeStatus = new bool[](pledgeCount);

        for (uint i = 0; i < pledgeCount; i++) {
            agencies[i] = mission.pledges[i].agency;
            bidAmounts[i] = mission.pledges[i].bidAmount;
            activeStatus[i] = mission.pledges[i].active;
        }

        return (agencies, bidAmounts, activeStatus);
    }
}