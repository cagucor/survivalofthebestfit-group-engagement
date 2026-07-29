document.addEventListener('DOMContentLoaded', function() {
    let voting = false;
    let newQR = document.createElement("canvas");
    newQR.id = "voters_qr";
    newQR.style.position = "fixed";
    newQR.style.width = "320px";
    newQR.style.height = "320px";
    newQR.style.background = "white";
    newQR.style.bottom = "65px";
    newQR.style.right = "25px";
    newQR.style.borderRadius = "0px 0px 20px 20px";
    document.body.appendChild(newQR);
    let QRmessage = document.createElement("div");
    QRmessage.innerHTML = "SCAN TO JOIN";
    QRmessage.id = "voters_qr_message";
    QRmessage.style.textAlign = "center";
    QRmessage.style.background = "white";
    QRmessage.style.fontSize = "20pt";
    QRmessage.style.fontWeight = "bold";
    QRmessage.style.position = "fixed";
    QRmessage.style.width = "320px";
    QRmessage.style.bottom = "385px";
    QRmessage.style.right = "25px";
    QRmessage.style.paddingTop = "15px";
    QRmessage.style.borderRadius = "20px 20px 0px 0px";
    document.body.appendChild(QRmessage);
    let newDiv = document.createElement("div");
    newDiv.id = "voters_container";
    newDiv.innerHTML = "Voters<br/>";
    newDiv.style.width = "160px";
    newDiv.style.textAlign = "center";
    newDiv.style.minHeight = "240px";
    newDiv.style.position = "fixed";
    newDiv.style.top = "0px";
    newDiv.style.left = "0px";
    document.body.appendChild(newDiv);
    let newDiv2 = document.createElement("div");
    newDiv2.id = "time_container";
    newDiv2.innerHTML = "";
    newDiv2.style.width = "60px";
    newDiv2.style.fontSize = "32pt";
    newDiv2.style.backgroundColor = "rgb(255, 219, 140)";
    newDiv2.style.textAlign = "center";
    newDiv2.style.minHeight = "60px";
    newDiv2.style.position = "fixed";
    newDiv2.style.marginRight = "auto";
    newDiv2.style.marginLeft = "auto";
    newDiv2.style.top = "0px";
    newDiv2.style.left = "0px";
    newDiv2.style.right = "0px";
    newDiv2.style.borderRadius = "0px 0px 20px 20px";
    newDiv2.style.visibility = "hidden";
    document.body.appendChild(newDiv2);
    let voters = 0;
    let yesvotes = 0;
    let novotes = 0;
    let beats = 0;
    let receiverID = "";
    let timefortask = 0;
    let voterEls = {};

    const WS_URL = 'wss://vote.carlosaguilera.xyz';
    let ws;
    let reconnectDelay = 1000;

    function connectWS() {
        ws = new WebSocket(WS_URL);

        ws.onopen = () => {
            reconnectDelay = 1000;
            ws.send(JSON.stringify({ type: 'create' }));
        };

        ws.onmessage = (event) => {
            let msg;
            try {
                msg = JSON.parse(event.data);
            } catch (e) {
                return;
            }

            if (msg.type === 'created') {
                console.log('Room code is:', msg.room);
                receiverID = msg.room;
                voters = 0;
                yesvotes = 0;
                novotes = 0;
                voterEls = {};
                newDiv.innerHTML = "Voters<br/>";
                var qr = new QRious({
                    element: document.getElementById('voters_qr'),
                    size: 700,
                    padding: 35,
                    value: 'https://cagucor.github.io/survivalofthebestfit-group-engagement/game/assets/vote.html#' + receiverID
                });
            }

            if (msg.type === 'voter-joined') {
                voters++;
                let newVoter = document.createElement("div");
                newVoter.id = 'voter-' + msg.voterId;
                newVoter.style.backgroundColor = "rgb(255, 219, 140)";
                newVoter.innerHTML = msg.voterId;
                newVoter.style.fontSize = "10pt";
                newVoter.style.padding = "2px";
                newVoter.style.textAlign = "center";
                newVoter.style.marginLeft = "3px";
                newVoter.style.marginTop = "3px";
                newVoter.style.display = "inline-flex";
                newDiv.appendChild(newVoter);
                voterEls[msg.voterId] = newVoter;
            }

            if (msg.type === 'voter-left') {
                let newVoter = voterEls[msg.voterId];
                if (newVoter) {
                    newDiv.removeChild(newVoter);
                    delete voterEls[msg.voterId];
                    voters--;
                }
            }

            if (msg.type === 'vote') {
                let newVoter = voterEls[msg.voterId];
                if (!newVoter) return;
                console.log('received data: ' + msg.value);
                if (msg.value === 'yes') {
                    if(newVoter.style.backgroundColor == "rgb(255, 219, 140)") {
                        yesvotes++;
                        newVoter.style.backgroundColor = "rgb(64, 228, 75)";
                        console.log('Yes:', yesvotes);
                    } else if(newVoter.style.backgroundColor == "rgb(255, 121, 121)") {
                        yesvotes++;
                        novotes--;
                        newVoter.style.backgroundColor = "rgb(64, 228, 75)";
                        console.log('Yes:', yesvotes);
                    }
                }
                if (msg.value === 'no') {
                    if(newVoter.style.backgroundColor == "rgb(255, 219, 140)") {
                        novotes++;
                        newVoter.style.backgroundColor = "rgb(255, 121, 121)";
                        console.log('No:', novotes);
                    } else if(newVoter.style.backgroundColor == "rgb(64, 228, 75)") {
                        novotes++;
                        yesvotes--;
                        newVoter.style.backgroundColor = "rgb(255, 121, 121)";
                        console.log('No:', novotes);
                    }
                }
                if(yesvotes + novotes == voters && voting == true){
                    voting = false;
                    if(yesvotes>=novotes)
                        document.getElementsByClassName("js-yes")[0].click();
                    else
                        document.getElementsByClassName("js-no")[0].click();
                }
            }
        };

        ws.onclose = () => {
            console.log('Disconnected from server, retrying in', reconnectDelay, 'ms');
            setTimeout(connectWS, reconnectDelay);
            reconnectDelay = Math.min(reconnectDelay * 2, 15000);
        };

        ws.onerror = () => {
            ws.close();
        };
    }
    connectWS();
    setInterval(function () {
        console.log("check")
        if(voting && document.getElementsByClassName("js-yes")[0].checkVisibility() == true){
            beats = beats + 0.2;
            if(beats > timefortask){
                if(yesvotes>=novotes)
                    document.getElementsByClassName("js-yes")[0].click();
                else
                    document.getElementsByClassName("js-no")[0].click();
            } else {
                newDiv2.innerHTML = parseInt(timefortask - beats);
                newDiv2.style.visibility = "visible";
            }
        }
        if(voting && document.getElementsByClassName("js-yes")[0].checkVisibility() == false) {
            let participants = newDiv.getElementsByTagName("div")
            for(let i=0;i<participants.length;i++){
                participants[i].style.backgroundColor = "rgb(255, 219, 140)";
                yesvotes = 0;
                novotes = 0;
            }
            newDiv2.innerHTML = "";
            newDiv2.style.visibility = "hidden";
            voting = false;
        }
        if(!voting && document.getElementsByClassName("js-yes")[0].checkVisibility() == true) {
            let participants = newDiv.getElementsByTagName("div")
            for(let i=0;i<participants.length;i++){
                participants[i].style.backgroundColor = "rgb(255, 219, 140)";
                yesvotes = 0;
                novotes = 0;
            }
            var peopletohire = parseInt(document.getElementsByClassName("js-hiring-goal")[0].childNodes[1].innerText.replace(" person", "").replace(" people", ""));
            if(document.getElementsByClassName("js-timer")[0].checkVisibility() == true) {
                var timeleft = parseInt(document.getElementsByClassName("js-timer")[0].childNodes[1].innerText.split(":")[1]);
                timefortask = (timeleft - 2) / peopletohire
            } else {
                timefortask = 20
            }
            newDiv2.innerHTML = timefortask;
            newDiv2.style.visibility = "visible";
            beats = 0
            voting = true;
        }
    }, 200);
}, false);
