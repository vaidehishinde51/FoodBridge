
let donations = JSON.parse(
    localStorage.getItem("foodbridgeDonations") || "[]"
);

const transitions = {
    "Match proposed": ["Confirmed", "Cancelled"],
    "Confirmed": ["Picked up", "Cancelled"],
    "Picked up": ["Completed", "Cancelled"]
};
const labels = { "Confirmed": "Confirm demo plan", "Picked up": "Mark demo picked up",
    "Completed": "Mark demo delivered", "Cancelled": "Cancel simulation" };
const locked = d => ["Confirmed","Picked up","Completed","Cancelled"].includes(d.status);
const form = document.getElementById("donationForm");

form.addEventListener("submit", function (event) {
    event.preventDefault();

    const pickupBy = document.getElementById("pickupBy").value;

    if (new Date(pickupBy) <= new Date()) {
        alert("Please select a future pickup deadline.");
        return;
    }

    const donation = {
        id: crypto.randomUUID(),
        donorName: document.getElementById("donorName").value.trim(),
        foodType: document.getElementById("foodType").value,
        servings: Number(document.getElementById("servings").value),
        area: document.getElementById("area").value,
        pickupBy: pickupBy,
        handlingNote: document.getElementById("handlingNote").value,
        status: "Pending matching",
        history: [{status:"Pending matching", at:new Date().toISOString()}]
    };

    donations.push(donation);

    localStorage.setItem(
        "foodbridgeDonations",
        JSON.stringify(donations)
    );

    form.reset();
    renderDonations();
});

function renderDonations() {
    const list = document.getElementById("donationList");
    list.replaceChildren();

    if (donations.length === 0) {
        list.textContent = "No donations registered yet.";
    }

    donations.forEach(donation => {
        const card = document.createElement("article");
        card.className = "donation-card";

        const heading = document.createElement("h3");
        heading.textContent = donation.donorName;
        card.appendChild(heading);

        const details = [
            donation.servings + " servings · " + donation.foodType,
            "Pickup area: " + donation.area,
            "Deadline: " + new Date(donation.pickupBy).toLocaleString()
        ];

        details.forEach(detail => {
            const p = document.createElement("p");
            p.textContent = detail;
            card.appendChild(p);
        });

        const status = document.createElement("span");
        status.className = "status";
        status.textContent = donation.status + (locked(donation) ? " (demo)" : "");
        card.appendChild(status);

if (!locked(donation)) {
const matchButton = document.createElement("button");
matchButton.type = "button";
matchButton.textContent = donation.match
    ? "Find new match"
    : "Find best match";

matchButton.className = "match-button";

matchButton.addEventListener("click", () => {
    proposeMatch(donation.id);
});

card.appendChild(matchButton);
}

if (donation.match) {

    const resultBox = document.createElement("div");
    resultBox.className = "match-result";

    if (donation.match.success) {

        const resultDetails = [
            "Recommended NGO: " + donation.match.ngoName,
            "Destination: " + donation.match.ngoBorough,
            "Transport: " + donation.match.transportName,
            "Vehicle: " + donation.match.vehicleType,
            "Estimated pickup: " + donation.match.pickupEta + " minutes",
            "Servings: " + donation.match.servings,
            locked(donation) ? "Demo lifecycle only — not real approval or delivery." : "Pending review; no real booking."
        ];

        resultDetails.forEach(detail => {
            const p = document.createElement("p");
            p.textContent = detail;
            resultBox.appendChild(p);
        });

    } else {

        resultBox.textContent = donation.match.reason;
        resultBox.className += " match-error";
    }

    card.appendChild(resultBox);
}

        for (const nextStatus of transitions[donation.status] || []) {
            const button = document.createElement("button");
            button.type = "button";
            button.className = nextStatus === "Cancelled" ? "match-button cancel-demo" : "match-button";
            button.textContent = labels[nextStatus];
            button.addEventListener("click", () => {
                const args = {donationId:donation.id,expectedStatus:donation.status,nextStatus};
                const check = checkStatusTransition(args);
                if (!check.ok) { alert(check.reason); return; }
                if (window.confirm(labels[nextStatus] + " for " + donation.donorName + " ("+donation.servings+" servings)? This is a browser-local simulation only. No real organization is notified.")) {
                    const receipt = applyStatusTransition(args);
                    if (!receipt.ok) alert(receipt.reason);
                }
            });
            card.appendChild(button);
        }
        if (Array.isArray(donation.history) && donation.history.length) {
            const history = document.createElement("details");
            history.className = "tracking-history";
            const title = document.createElement("summary");
            title.textContent = "Tracking history";
            history.appendChild(title);
            for (const entry of donation.history) {
                const row = document.createElement("p");
                row.textContent = entry.status + " · " + new Date(entry.at).toLocaleString();
                history.appendChild(row);
            }
            card.appendChild(history);
        }
        list.appendChild(card);
    });

    updateDashboard();
}

function getImpact() {
    const count = status => donations.filter(d=>d.status===status).length;
    const offered = donations.reduce((sum,d)=>sum+d.servings,0);
    const delivered = donations.filter(d=>d.status==="Completed").reduce((sum,d)=>sum+d.servings,0);
    return {ok:true,fictionalDemo:true,totalDonations:donations.length,servingsOffered:offered,
        servingsDelivered:delivered,proposed:count("Match proposed"),confirmed:count("Confirmed"),
        pickedUp:count("Picked up"),completed:count("Completed"),cancelled:count("Cancelled"),
        deliveredPercent:offered?Math.round(delivered/offered*100):0};
}

function updateDashboard() {
    const stats=getImpact();
    const fields={totalDonations:stats.totalDonations,mealsOffered:stats.servingsOffered,
        mealsRedistributed:stats.servingsDelivered,proposedCount:stats.proposed,
        confirmedCount:stats.confirmed,inTransitCount:stats.pickedUp,completedCount:stats.completed,
        cancelledCount:stats.cancelled,impactPercent:stats.deliveredPercent+"%"};
    for(const [id,value] of Object.entries(fields)) document.getElementById(id).textContent=value;
    document.getElementById("impactProgress").value=stats.deliveredPercent;
}
renderDonations();
let partners = null;

async function loadPartners() {
    try {
        const response = await fetch("./partners.json");

        if (!response.ok) {
            throw new Error("Unable to load partner data");
        }

        partners = await response.json();

        console.log("FoodBridge partners loaded:", partners);

        document.getElementById("partnerSummary").textContent =
            `${partners.donors.length} donors · ` +
            `${partners.ngos.length} NGOs · ` +
            `${partners.transportProviders.length} transport providers`;

    } catch (error) {
        console.error(error);

        document.getElementById("partnerSummary").textContent =
            "Unable to load partner network.";
    }
}

const partnersReady = loadPartners();

function findBestMatch(donation) {

    if (!partners) {
        return {
            success: false,
            reason: "Partner dataset is not loaded."
        };
    }

    const minutesRemaining =
        (new Date(donation.pickupBy) - new Date()) / 60000;

    if (!Number.isFinite(minutesRemaining) || minutesRemaining <= 0) {
        return {
            success: false,
            reason: "The pickup deadline has passed."
        };
    }

    // Find eligible NGOs
    const eligibleNGOs = partners.ngos.filter(ngo =>
        ngo.available &&
        ngo.capacity >= donation.servings &&
        ngo.acceptedFoodTypes.includes(donation.foodType) &&
        ngo.pickupAreas.includes(donation.area)
    );

    if (eligibleNGOs.length === 0) {
        return {
            success: false,
            reason: "No compatible NGO has sufficient capacity."
        };
    }

    const possibleMatches = [];

    // Find compatible transport for each eligible NGO
    eligibleNGOs.forEach(ngo => {

        const eligibleTransport =
            partners.transportProviders.filter(transport =>
                transport.available &&
                transport.maxServings >= donation.servings &&
                transport.serviceAreas.includes(donation.area) &&
                transport.serviceAreas.includes(ngo.borough) &&
                transport.pickupEtaMinutes <= minutesRemaining
            );

        eligibleTransport.forEach(transport => {

            const sameBorough = ngo.borough === donation.area;

            const score =
                (sameBorough ? 1000 : 0) -
                transport.pickupEtaMinutes;

            possibleMatches.push({
                ngo: ngo,
                transport: transport,
                score: score
            });
        });
    });

    if (possibleMatches.length === 0) {
        return {
            success: false,
            reason: "No compatible transport meets the pickup requirements."
        };
    }

    // Rank suitable combinations
    possibleMatches.sort((a, b) => b.score - a.score);

    const best = possibleMatches[0];

    return {
        success: true,
        ngoName: best.ngo.name,
        ngoId: best.ngo.id,
        ngoBorough: best.ngo.borough,
        transportName: best.transport.name,
        transportId: best.transport.id,
        vehicleType: best.transport.vehicleType,
        pickupEta: best.transport.pickupEtaMinutes,
        servings: donation.servings
    };
}

function proposeMatch(donationId) {

    const donation = donations.find(d => d.id === donationId);

    if (!donation) {
        return;
    }
    if (locked(donation)) return {ok:false,reason:"This simulation has already started or ended."};

    if (!partners) {
        alert("Please wait until the partner network loads.");
        return;
    }

    const result = findBestMatch(donation);
    return saveMatch(donation, result);
}

function saveMatch(donation, result) {
    if (locked(donation)) return {ok:false,reason:"Cannot change an active or closed simulation."};
    donation.match = result;

    donation.status = result.success
        ? "Match proposed"
        : "No match found";
    appendHistory(donation);

    localStorage.setItem(
        "foodbridgeDonations",
        JSON.stringify(donations)
    );

    renderDonations();
    return { ok: true, donationId: donation.id, status: donation.status, match: structuredClone(result) };
}

// The form, manual matching button and agent actions share this page state.
function donationSummary(donation) {
    const { id, donorName, foodType, servings, area, pickupBy, status } = donation;
    return { id, donorName, foodType, servings, area, pickupBy, status, match: donation.match ? structuredClone(donation.match) : null, history: structuredClone((donation.history || []).slice(-10)) };
}

async function readPartners(key) {
    await partnersReady;
    if (!partners) return { ok: false, reason: "Partner dataset is not loaded." };
    return { ok: true, fictionalDemo: true, city: partners.city, partnerPage: key === "ngos" ? "http://localhost:8081/" : "http://[::1]:8082/", [key]: structuredClone(partners[key]) };
}

async function previewMatch(donationId) {
    await partnersReady;
    const donation = donations.find(d => d.id === donationId);
    if (!donation) return { ok: false, reason: "Donation not found. Register it on the page first." };
    if (locked(donation)) return {ok:false,reason:"This simulation has already started or ended."};
    const result = findBestMatch(donation);
    if (!result.success) return { ok: false, reason: result.reason };
    return { ok: true, fictionalDemo: true, donationId, ...result };
}

function checkProposal(args) {
    const donation = donations.find(d => d.id === args.donationId);
    if (!donation) return { ok: false, reason: "Donation not found." };
    if (locked(donation)) return {ok:false,reason:"This simulation has already started or ended."};
    const result = findBestMatch(donation);
    if (!result.success) return { ok: false, reason: result.reason };
    if (result.ngoId !== args.ngoId || result.transportId !== args.transportId ||
        result.pickupEta !== args.pickupEta) {
        return { ok: false, reason: "The match changed. Preview it again before saving." };
    }
    return { ok: true, donation: donationSummary(donation), match: result };
}

function appendHistory(donation) {
    if (!Array.isArray(donation.history)) donation.history=[];
    donation.history.push({status:donation.status,at:new Date().toISOString()});
}

function checkStatusTransition(args) {
    const donation = donations.find(d=>d.id===args.donationId);
    if (!donation) return {ok:false,reason:"Donation not found."};
    if (donation.status !== args.expectedStatus)
        return {ok:false,reason:"Donation status changed. Read the current status and try again if needed."};
    if (!(transitions[donation.status] || []).includes(args.nextStatus))
        return {ok:false,reason:"Invalid transition. Complete the demo lifecycle in order."};
    if (args.nextStatus !== "Cancelled" && !donation.match?.success)
        return {ok:false,reason:"A saved match is required."};
    if (args.nextStatus === "Confirmed") {
        const fresh=findBestMatch(donation);
        if (!fresh.success) return {ok:false,reason:fresh.reason};
        if (fresh.ngoId!==donation.match.ngoId || fresh.transportId!==donation.match.transportId ||
            fresh.pickupEta!==donation.match.pickupEta)
            return {ok:false,reason:"The proposed match changed. Find and review a new match."};
    }
    if (args.nextStatus === "Picked up" && new Date(donation.pickupBy)<=new Date())
        return {ok:false,reason:"The demo pickup deadline has passed. Cancel this simulation."};
    return {ok:true,donation:donationSummary(donation),nextStatus:args.nextStatus};
}

function applyStatusTransition(args) {
    const check=checkStatusTransition(args);
    if (!check.ok) return check;
    const donation=donations.find(d=>d.id===args.donationId);
    donation.status=args.nextStatus;
    appendHistory(donation);
    localStorage.setItem("foodbridgeDonations",JSON.stringify(donations));
    renderDonations();
    return {ok:true,fictionalDemo:true,donation:donationSummary(donation),impact:getImpact()};
}

export const FoodBridgePage = {
    getImpact,
    checkStatusTransition,
    applyStatusTransition,
    getDonations() {
        return { ok: true, fictionalDemo: true, total: donations.length,
                 donations: donations.slice(-100).map(donationSummary),
                 truncated: donations.length > 100 };
    },
    getNGOs: () => readPartners("ngos"),
    getTransportProviders: () => readPartners("transportProviders"),
    previewMatch,
    checkProposal,
    saveProposal(args) {
        const check = checkProposal(args);
        if (!check.ok) return check;
        return saveMatch(donations.find(d => d.id === args.donationId), check.match);
    }
};
