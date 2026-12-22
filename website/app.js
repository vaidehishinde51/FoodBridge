
let donations = JSON.parse(
    localStorage.getItem("foodbridgeDonations") || "[]"
);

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
        status: "Pending matching"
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
        status.textContent = donation.status;
        card.appendChild(status);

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
            "Pending recipient review and approval."
        ];

        resultDetails.forEach(detail => {
            const p = document.createElement("p");
            p.textContent = detail;
            resultBox.appendChild(p);
        });

    } else {

        resultBox.textContent = donation.match.reason;
        resultBox.classList.add("match-error");
    }

    card.appendChild(resultBox);
}

        list.appendChild(card);
    });

    updateDashboard();
}

function updateDashboard() {
    document.getElementById("totalDonations").textContent =
        donations.length;

    document.getElementById("mealsOffered").textContent =
        donations.reduce((total, d) => total + d.servings, 0);

    document.getElementById("mealsRedistributed").textContent =
        donations.filter(d => d.status === "Completed")
                 .reduce((total, d) => total + d.servings, 0);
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

loadPartners();

function findBestMatch(donation) {

    if (!partners) {
        return {
            success: false,
            reason: "Partner dataset is not loaded."
        };
    }

    const minutesRemaining =
        (new Date(donation.pickupBy) - new Date()) / 60000;

    if (minutesRemaining <= 0) {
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

    if (!partners) {
        alert("Please wait until the partner network loads.");
        return;
    }

    const result = findBestMatch(donation);

    donation.match = result;

    donation.status = result.success
        ? "Match proposed"
        : "No match found";

    localStorage.setItem(
        "foodbridgeDonations",
        JSON.stringify(donations)
    );

    renderDonations();
}
