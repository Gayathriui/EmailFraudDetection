const themeBtn =
    document.getElementById("themeBtn");

themeBtn.addEventListener("click", () => {

    document.body.classList.toggle("light-mode");

    if(document.body.classList.contains("light-mode")){

        themeBtn.innerHTML = "☀️";

    }

    else{

        themeBtn.innerHTML = "🌙";
    }

});
async function checkEmail(){

    const email =
        document.getElementById("emailInput").value;

    const resultBox =
        document.getElementById("result");

    if(email.trim() === ""){

        resultBox.innerHTML = `
            <h2>Please enter email text</h2>
        `;

        return;
    }

    resultBox.innerHTML = `
        <div class="loader"></div>
        <h2>Analyzing email...</h2>
    `;

    try{

        const response = await fetch(
            "http://127.0.0.1:5000/predict",
            {
                method:"POST",

                headers:{
                    "Content-Type":"application/json"
                },

                body:JSON.stringify({
                    email:email
                })
            }
        );

        const data = await response.json();

        let predictionText =
            data.prediction === 1
            ? "⚠️ Spam/Fraud Detected"
            : "✅ Safe Email";

        let color = "green";

        if(data.risk_score > 70){
            color = "red";
        }
        else if(data.risk_score > 40){
            color = "orange";
        }

        resultBox.innerHTML = `

            <h2>${predictionText}</h2>

            <p>
                Confidence:
                ${(data.confidence * 100).toFixed(2)}%
            </p>

            <p>
                Risk Score:
                ${data.risk_score}
            </p>

            <div class="risk-bar">
                <div
                    class="risk-fill"
                    style="
                        width:${data.risk_score}%;
                        background:${color};
                    "
                ></div>
            </div>

            <h3>AI Explanation</h3>

            <ul>
                ${data.explanation.map(item =>
                    `<li>${item}</li>`
                ).join('')}
            </ul>

        `;

        loadHistory();

    }

    catch(error){

        resultBox.innerHTML = `
            <h2>Server connection error</h2>
        `;

        console.log(error);
    }
}

function copyResult(){

    const text =
        document.getElementById("result").innerText;

    navigator.clipboard.writeText(text);

    alert("Result copied");
}

async function loadHistory(){

    const response = await fetch(
        "http://127.0.0.1:5000/history"
    );

    const data = await response.json();

    const historyBox =
        document.getElementById("history");

    historyBox.innerHTML = "";

    data.forEach(item => {

        let status =
            item.prediction === 1
            ? "⚠️ Fraud"
            : "✅ Safe";

        historyBox.innerHTML += `

            <div class="history-item">

                <p><b>Status:</b> ${status}</p>

                <p>
                    <b>Risk Score:</b>
                    ${item.risk_score}
                </p>

                <p>
                    <b>Time:</b>
                    ${item.timestamp}
                </p>

            </div>
        `;
    });
}

loadHistory();
// DASHBOARD CHARTS

let pieChart;
let barChart;

// Load analytics
async function loadAnalytics(){

    const response = await fetch(
        "http://127.0.0.1:5000/analytics"
    );

    const data = await response.json();

    // Update cards

    document.getElementById(
        "totalEmails"
    ).innerText = data.total_emails;

    document.getElementById(
        "fraudEmails"
    ).innerText = data.fraud_detected;

    document.getElementById(
        "safeEmails"
    ).innerText = data.safe_emails;

    // PIE CHART

    const pieCtx =
        document.getElementById(
            "pieChart"
        );

    if(pieChart){
        pieChart.destroy();
    }

    pieChart = new Chart(pieCtx, {

        type:'pie',

        data:{

            labels:[
                'Fraud',
                'Safe'
            ],

            datasets:[{

                data:[
                    data.fraud_detected,
                    data.safe_emails
                ],

                backgroundColor:[
                    '#ef4444',
                    '#22c55e'
                ]
            }]
        }
    });

    // BAR CHART

    const barCtx =
        document.getElementById(
            "barChart"
        );

    if(barChart){
        barChart.destroy();
    }

    barChart = new Chart(barCtx, {

        type:'bar',

        data:{

            labels:[
                'Total',
                'Fraud',
                'Safe'
            ],

            datasets:[{

                label:'Email Analytics',

                data:[
                    data.total_emails,
                    data.fraud_detected,
                    data.safe_emails
                ],

                backgroundColor:[
                    '#3b82f6',
                    '#ef4444',
                    '#22c55e'
                ]
            }]
        },

        options:{
            responsive:true
        }
    });
}

// Auto load dashboard
loadAnalytics();