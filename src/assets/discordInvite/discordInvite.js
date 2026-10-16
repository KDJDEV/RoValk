
window.discordInvite = function () {

    var i = {},
        e = "1.0";
    return {
        init: function (e) {
            e.inviteCode = void 0 !== e.inviteCode && e.inviteCode, e.title = void 0 !== e.title ? e.title : "", e.introText = void 0 !== e.introText ? e.introText : "YOU'VE BEEN INVITED TO JOIN A SERVER", e.joinText = void 0 !== e.joinText ? e.joinText : "Join", e.joinedText = void 0 !== e.joinedText ? e.joinedText : "Joined", e.width = void 0 !== e.width ? e.width : 370, e.miniMode = void 0 !== e.miniMode && e.miniMode, e.hideIntro = void 0 !== e.hideIntro && e.hideIntro, e.targetElement = void 0 !== e.targetElement ? e.targetElement : "#discordInviteBox", i.inviteCode = e.inviteCode, i.title = e.title, i.introText = e.introText, i.joinText = e.joinText, i.joinedText = e.joinedText, i.miniMode = e.miniMode, i.hideIntro = e.hideIntro, i.width = e.width, i.targetElement = e.targetElement
        },
        render: async function () {
            if (discordCode = i.inviteCode, discordCode && "" !== discordCode) {
                i.miniMode ? i.width = "auto" : "number" == typeof i.width && (i.width = i.width + "px");
                var t = '<div id="discordInvite" style="width: ' + i.width + ';"><h5 id="introText" class="noselect loadHidden">' + i.introText + '</h5><div id="discordData"><div id="serverImg" class="discordLink loadHidden" style="background: rgb(54, 57, 63) repeat scroll 50% 50% / 100% 100% padding-box padding-box;"></div><div id="discordInfo"><div id="serverNameBox" class="discordLink"><span class="noselect" id="serverName">' + i.title + '</span></div><div id="status" class="loadHidden"><div id="statusIndicators" class="noselect"><i id="onlineInd"></i><span id="numOnline">... Online</span><i id="offlineInd"></i><span id="numTotal">... Members</span></div></div></div><button type="button" class="discordLink" id="callToAction"><div id="buttonText" class="noselect">' + i.joinText + '</div></button></div></div>';
                var d = '<div id="joinedDiscord">' + i.joinedText + '<svg name="Checkmark" width="18" height="18" viewBox="0 0 18 18" xmlns="http://www.w3.org/2000/svg" id="discordSVG"><g fill="none" fill-rule="evenodd" id="gDiscord"><polyline stroke="currentColor" stroke-width="2" points="3.5 9.5 7 13 15 5" id="discordPolyline"></polyline></g></svg></div>';
                document.querySelector(i.targetElement).innerHTML += t;
                document.querySelector(i.targetElement).setAttribute("version", e);
                var xhr = new XMLHttpRequest();
                xhr.onreadystatechange = function () {
                    if (xhr.readyState === 4) {
                        if (xhr.status === 200) {
                            var e = JSON.parse(xhr.responseText);
                            e.code;
                            var t = e.approximate_member_count.toLocaleString("en") + " Members",
                                o = e.approximate_presence_count.toLocaleString("en") + " Online",
                                n = e.guild.name,
                                r = "https://cdn.discordapp.com/icons/" + e.guild.id + "/" + e.guild.icon + ".jpg";
                            document.querySelector("#serverName").innerHTML = n;
                            document.querySelector("#serverImg").style.backgroundImage = "url(" + r + ")";
                            document.querySelector("#numTotal").innerHTML = t;
                            document.querySelector("#numOnline").innerHTML = o;
                            document.querySelectorAll(".discordLink").forEach(function (element) {
                                element.addEventListener("click", function () {
                                    document.querySelector("#callToAction").innerHTML = d;
                                    document.querySelector("#callToAction").setAttribute("id", "callToAction-clicked");
                                    url = "https://discordapp.com/invite/" + i.inviteCode;
                                    window.open(url, "_blank");
                                });
                            });
                            document.querySelectorAll(".loadHidden").forEach(function (element) {
                                element.style.display = "block";
                            });
                            if (i.miniMode) {
                                document.querySelector("#offlineInd").style.display = "none";
                                document.querySelector("#numTotal").style.display = "none";
                            }
                            if (i.hideIntro) {
                                document.querySelector("#introText").style.display = "none";
                            }
                        } else {
                            document.querySelector("#discordInvite").style.width = "auto";
                            var e = null;
                            if (typeof xhr.responseJSON !== "undefined") {
                                document.querySelector("#buttonText").innerHTML = xhr.responseJSON.message;
                                document.querySelector("#discordInfo").remove();
                            } else {
                                document.querySelector("#discordData").remove();
                                e = true;
                            }
                            if (e) {
                                document.querySelector("#introText").innerHTML = "ERROR: Invalid Data URL.";
                            } else {
                                document.querySelector("#introText").innerHTML = "An error has occurred.";
                            }
                            document.querySelector("#introText").style.margin = "0";
                            document.querySelector("#introText").style.display = "block";
                        }
                    }
                };
                xhr.open("GET", "https://discordapp.com/api/v6/invite/" + discordCode + "?with_counts=true", true);
                xhr.send();
            } else {
                document.querySelector(i.targetElement).innerHTML = "Error: No Invite Code Provided";
                document.querySelector(i.targetElement).setAttribute("id", "discordInviteError");
                document.querySelector(i.targetElement).style.display = "inline-block";
            }
        }
    }
}();
