// --- Game Constants ---
const INITIAL_CHIPS = 100;
const BET_AMOUNT = 10;
const BJ_PAYOUT_RATIO = 1.5; // 3:2 payout

const CARD_RANKS = ['2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K', 'A'];

// --- Game State ---
let playerChips = INITIAL_CHIPS;
let currentBet = BET_AMOUNT;
let playerHand = [];
let dealerHand = [];
let isGameActive = false;

// --- DOM Elements ---
const chipsCountEl = document.getElementById('chips-count');
const dealerCardsEl = document.getElementById('dealer-cards');
const playerCardsEl = document.getElementById('player-cards');
const dealerScoreEl = document.getElementById('dealer-score');
const playerScoreEl = document.getElementById('player-score');
const statusMessageEl = document.getElementById('status-message');
const btnDeal = document.getElementById('btn-deal');
const btnHit = document.getElementById('btn-hit');
const btnStand = document.getElementById('btn-stand');
const btnDouble = document.getElementById('btn-double');

// --- Core Logic Functions ---

function getCardValue(rank) {
    if (['J', 'Q', 'K'].includes(rank)) return 10;
    if (rank === 'A') return 11;
    return parseInt(rank);
}

function calculateHandValue(hand) {
    let value = hand.reduce((sum, rank) => sum + getCardValue(rank), 0);
    let numAces = hand.filter(rank => rank === 'A').length;

    // Adjust for Aces (soft count)
    while (value > 21 && numAces > 0) {
        value -= 10;
        numAces--;
    }
    return value;
}

function drawCard() {
    // Simple draw from the theoretical "infinite deck"
    return CARD_RANKS[Math.floor(Math.random() * CARD_RANKS.length)];
}

// --- DOM/Render Functions ---

function updateDisplay() {
    chipsCountEl.textContent = playerChips;
    btnDeal.textContent = `DEAL ($${BET_AMOUNT})`;
    
    // Check if the player can afford the base bet
    if (playerChips < BET_AMOUNT) {
        statusMessageEl.textContent = "GAME OVER! Insufficient chips to bet.";
        btnDeal.disabled = true;
    }
}

function renderHand(element, hand, isDealer, isInitialDeal) {
    element.innerHTML = '';
    let cardHTML = '';

    hand.forEach((rank, index) => {
        let isHidden = isDealer && isInitialDeal && index === 1;
        let cardClass = isHidden ? 'card hidden' : 'card';
        let cardContent = isHidden ? '?' : rank;
        
        // Simple 8-bit sound placeholder
        if (!isHidden) console.log("Sound: *blip* (Card dealt)");

        cardHTML += `<div class="${cardClass}">${cardContent}</div>`;
    });
    element.innerHTML = cardHTML;
}

function updateScores(isDealerTurn = false) {
    const pVal = calculateHandValue(playerHand);
    const dVal = calculateHandValue(dealerHand);
    
    playerScoreEl.textContent = pVal;
    
    // Dealer score shows '?' until the end of the hand or Dealer's turn starts
    if (isDealerTurn) {
        dealerScoreEl.textContent = dVal;
    } else {
        // Only show up-card value for dealer
        dealerScoreEl.textContent = getCardValue(dealerHand[0]) + "+?";
    }
    
    // Update player score to reveal actual value
    renderHand(playerCardsEl, playerHand, false, false);
}

function setControls(deal, hit, stand, double) {
    btnDeal.disabled = !deal;
    btnHit.disabled = !hit;
    btnStand.disabled = !stand;
    // Double is only allowed on the first two cards and if chips permit
    btnDouble.disabled = !double || playerHand.length !== 2 || playerChips < currentBet;
}

// --- Game Flow Functions ---

function checkBlackjack() {
    const pVal = calculateHandValue(playerHand);
    const dVal = calculateHandHandValue(dealerHand);

    // Initial Blackjacks check
    if (pVal === 21 && dVal === 21) {
        endHand("PUSH! Both have Blackjack.", currentBet);
    } else if (pVal === 21) {
        endHand("BLACKJACK! Player wins 3:2!", currentBet + Math.floor(currentBet * BJ_PAYOUT_RATIO));
    } else if (dVal === 21) {
        endHand("Dealer Blackjack. You lose.", 0);
    } else {
        // No initial BJ, Player's turn starts
        isGameActive = true;
        setControls(false, true, true, true);
        statusMessageEl.textContent = "Hit, Stand, or Double Down?";
    }
}

function dealerTurn() {
    setControls(false, false, false, false);
    statusMessageEl.textContent = "Dealer's turn...";
    
    // Reveal dealer's down card
    renderHand(dealerCardsEl, dealerHand, true, false);
    updateScores(true);
    
    // Use a delay for a dramatic/readable effect
    setTimeout(() => {
        let dVal = calculateHandValue(dealerHand);
        
        // Dealer hits until 17 or more (S17 rule)
        while (dVal < 17) {
            dealerHand.push(drawCard());
            renderHand(dealerCardsEl, dealerHand, true, false);
            dVal = calculateHandValue(dealerHand);
            updateScores(true);
            console.log("Dealer hits..."); // Placeholder for 'boop' sound
        }

        // Final Payout Logic
        const pVal = calculateHandValue(playerHand);
        
        if (dVal > 21) {
            endHand(`DEALER BUSTS! You win $${currentBet}!`, currentBet * 2);
        } else if (pVal > dVal) {
            endHand(`YOU WIN! You beat the Dealer with ${pVal}.`, currentBet * 2);
        } else if (pVal < dVal) {
            endHand(`DEALER WINS! Dealer has ${dVal}.`, 0);
        } else {
            endHand("PUSH! Bet returned.", currentBet);
        }
    }, 1500); // Wait 1.5 seconds before dealer reveals and plays
}

function endHand(message, winnings) {
    isGameActive = false;
    playerChips += winnings;
    
    statusMessageEl.textContent = message;
    
    updateDisplay();
    // Show final state of dealer hand
    renderHand(dealerCardsEl, dealerHand, true, false);
    dealerScoreEl.textContent = calculateHandValue(dealerHand);
    
    // Allow new deal
    setControls(true, false, false, false);
}

// --- Event Handlers ---

btnDeal.onclick = function() {
    if (isGameActive || playerChips < BET_AMOUNT) return;
    
    // Reset state
    playerHand = [];
    dealerHand = [];
    currentBet = BET_AMOUNT;
    
    // Deduct bet and update display
    playerChips -= currentBet;
    updateDisplay();
    
    // Deal 2 cards to player and dealer
    playerHand.push(drawCard(), drawCard());
    dealerHand.push(drawCard(), drawCard());
    
    // Render initial hands (Dealer's second card is hidden)
    renderHand(playerCardsEl, playerHand, false, true);
    renderHand(dealerCardsEl, dealerHand, true, true);
    
    checkBlackjack();
    updateScores();
}

btnHit.onclick = function() {
    if (!isGameActive) return;
    
    playerHand.push(drawCard());
    updateScores();
    
    const pVal = calculateHandValue(playerHand);
    
    // Disable Double Down after a hit
    setControls(false, true, true, false); 
    
    if (pVal > 21) {
        endHand("BUST! You lose.", 0);
    } else if (pVal === 21) {
        dealerTurn();
    }
}

btnStand.onclick = function() {
    if (!isGameActive) return;
    console.log("Sound: *boop* (Stand)");
    dealerTurn();
}

btnDouble.onclick = function() {
    // Check game active, exactly two cards, and sufficient chips for the second bet
    if (!isGameActive || playerHand.length !== 2 || playerChips < currentBet) return;

    // Deduct second bet
    playerChips -= currentBet;
    currentBet *= 2;
    updateDisplay();
    
    // Hit one card
    playerHand.push(drawCard());
    updateScores();

    // Turn ends regardless of score (unless bust)
    const pVal = calculateHandValue(playerHand);
    if (pVal > 21) {
        endHand("BUST! You lose (Double Down).", 0);
    } else {
        dealerTurn();
    }
}

// --- Initialization ---
function initGame() {
    updateDisplay();
    setControls(true, false, false, false); // Only DEAL button is active
    statusMessageEl.textContent = "Place your $10 bet and DEAL!";
    playerScoreEl.textContent = '?';
    dealerScoreEl.textContent = '?';
}

initGame();
