<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Tournament Arena</title>
    <link rel="stylesheet" href="https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.4.0/css/all.min.css">
    <style>
        * { box-sizing: border-box; margin: 0; padding: 0; font-family: 'Segoe UI', sans-serif; }
        body { background-color: #0b0b0e; color: #ffffff; padding-bottom: 80px; }
        .container { padding: 15px; max-width: 500px; margin: 0 auto; }
        
        /* Auth layout styling */
        .auth-box { background: #131317; padding: 25px; border-radius: 12px; border: 1px solid #25252b; margin-top: 40px; }
        .auth-box h2 { color: #ffaa00; margin-bottom: 15px; text-align: center; }
        .auth-box input, .auth-box select { width: 100%; padding: 12px; margin-bottom: 12px; background: #1e1e24; border: 1px solid #333; color: #fff; border-radius: 6px; }
        
        /* Match Cards */
        .match-card { background: #131317; border-radius: 12px; padding: 16px; margin-bottom: 15px; border: 1px solid #25252b; border-top: 3px solid #ffaa00; }
        .match-card h3 { margin-bottom: 8px; }
        .match-detail-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 8px; background: #1d1d24; padding: 12px; border-radius: 8px; font-size: 12px; color: #ccc; margin-bottom: 12px; }
        .detail-item { display: flex; align-items: center; gap: 6px; }
        .detail-item i { color: #ffaa00; }
        
        .auth-btn { width: 100%; background: #ffaa00; color: #000; border: none; padding: 12px; font-weight: bold; border-radius: 6px; cursor: pointer; text-transform: uppercase; display: block; text-align: center; text-decoration: none; }
        .auth-btn:disabled { background: #333; color: #777; cursor: not-allowed; }
        
        /* Navigation Bottom Menu */
        .bottom-nav { position: fixed; bottom: 0; left: 0; width: 100%; background: #131317; display: flex; justify-content: space-around; padding: 12px 0; border-top: 1px solid #25252b; z-index: 999; }
        .nav-item { color: #777; text-decoration: none; display: flex; flex-direction: column; align-items: center; font-size: 11px; gap: 4px; width: 25%; }
        .nav-item.active { color: #ffaa00; }
        .nav-item i { font-size: 18px; }
        
        /* Modal System */
        .modal-overlay { position: fixed; top: 0; left: 0; width: 100%; height: 100%; background: rgba(0,0,0,0.85); display: flex; justify-content: center; align-items: center; z-index: 10000; opacity: 0; pointer-events: none; transition: opacity 0.3s; }
        .modal-overlay.open { opacity: 1; pointer-events: auto; }
        .modal-box { background: #191920; border: 1px solid #2d2d35; padding: 22px; border-radius: 12px; width: 92%; max-width: 400px; text-align: center; }
        .modal-actions { display: flex; flex-direction: column; gap: 10px; margin-top: 15px; }
        
        /* Dynamic search boxes */
        .search-results { background: #1e1e24; border: 1px solid #333; max-height: 120px; overflow-y: auto; text-align: left; border-radius: 6px; display: none; margin-bottom: 10px; }
        .search-user-row { padding: 10px; border-bottom: 1px solid #2d2d35; display: flex; justify-content: space-between; cursor: pointer; font-size: 13px; }
        .selected-pill-box { display: flex; flex-wrap: wrap; gap: 6px; margin-bottom: 10px; margin-top: 8px; }
        .selected-pill { background: #ffaa00; color: #000; padding: 4px 10px; border-radius: 20px; font-size: 12px; font-weight: bold; display: flex; align-items: center; gap: 5px; }
        
        /* Sidebar layout styling for panel */
        .admin-layout { display: flex; min-height: 100vh; }
        .admin-sidebar { width: 70px; background: #131317; border-right: 1px solid #25252b; display: flex; flex-direction: column; align-items: center; padding-top: 20px; gap: 25px; }
        .sidebar-icon { color: #555; font-size: 20px; cursor: pointer; text-decoration: none; width: 45px; height: 45px; display: flex; align-items: center; justify-content: center; border-radius: 8px; }
        .sidebar-icon.active { color: #ffaa00; background: #1e1e24; }
        .admin-main { flex: 1; padding: 15px; background: #0b0b0e; }
        
        .toggle-btn-grp { display: flex; background: #131317; border-radius: 8px; padding: 4px; border: 1px solid #25252b; margin-bottom: 20px; }
        .toggle-tab-btn { flex: 1; background: none; border: none; color: #777; padding: 10px; font-weight: bold; border-radius: 6px; cursor: pointer; font-size: 13px; }
        .toggle-tab-btn.active { background: #ffaa00; color: #000; }

        #actionToast { position: fixed; bottom: -100px; left: 50%; transform: translateX(-50%); background: #ffaa00; color: #000; padding: 12px 24px; font-weight: bold; border-radius: 30px; z-index: 10005; transition: bottom 0.4s; font-size: 13px; text-align: center; }
        #actionToast.show { bottom: 90px; }
    </style>
</head>
<body>

    <div id="actionToast"><span id="toastMsg">Processing...</span></div>

    <div class="modal-overlay" id="joinModal">
        <div class="modal-box">
            <h3 style="color:#ffffff; font-size: 18px; margin-bottom:12px;">Confirm Action</h3>
            <p id="mDesc" style="font-size:14px; color:#aaa; margin-bottom:15px; line-height: 1.5;"></p>
            
            <div id="inviteWorkflowSection" style="display:none; text-align:left; border-top:1px solid #25252b; padding-top:12px; margin-bottom: 10px;">
                <p style="font-size: 12px; color: #ffaa00; margin-bottom: 8px;"><i class="fa-solid fa-users"></i> Form Your Team:</p>
                <input type="text" id="playerSearchInput" placeholder="Type username or Player ID..." onkeyup="fetchPlayersFromDb()" style="width: 100%; padding: 10px; background: #1e1e24; border: 1px solid #333; color: #fff; border-radius: 6px; font-size: 13px;">
                <div class="search-results" id="searchResultsBox"></div>
                <div class="selected-pill-box" id="selectedPlayersBox"></div>
            </div>

            <div class="modal-actions" id="modalActionButtons"></div>
            <button style="background:none; color:#777; border:none; margin-top:12px; cursor:pointer; font-size:13px;" onclick="closeModal()">Cancel</button>
        </div>
    </div>

    <% if (page !== 'login' && page !== 'register' && page !== 'admin') { %>
        <div style="background:#131317; padding:15px; border-bottom:1px solid #25252b; display:flex; justify-content:space-between; align-items:center;">
            <h1 style="font-size:16px; color:#ffaa00;"><i class="fa-solid fa-gamepad"></i> Arena Hub</h1>
            <a href="/logout" style="color:#ff3366; text-decoration:none; font-size:13px; font-weight:bold;">Logout</a>
        </div>
    <% if (user) { %>
        <input type="hidden" id="currentLoggedInAdminId" value="<%= user.id %>">
    <% } %>
    <% } %>

    <% if (page !== 'admin') { %>
    <div class="container">

        <% if (page === 'login') { %>
            <div class="auth-box">
                <h2>Login</h2>
                <% if(error) { %> <p style="color:red; text-align:center; margin-bottom:10px;"><%= error %></p> <% } %>
                <form action="/login" method="POST">
                    <input type="email" name="email" placeholder="Email Address" required>
                    <input type="password" name="password" placeholder="Password" required>
                    <button type="submit" class="auth-btn">Sign In</button>
                </form>
                <p style="text-align:center; margin-top:15px; font-size:13px;">Don't have an account? <a href="/register" style="color:#ffaa00; text-decoration: none;">Register</a></p>
            </div>
        <% } %>

        <% if (page === 'register') { %>
            <div class="auth-box">
                <h2>Register</h2>
                <% if(error) { %> <p style="color:red; text-align:center; margin-bottom:10px;"><%= error %></p> <% } %>
                <form action="/register" method="POST">
                    <input type="text" name="username" placeholder="Username" required>
                    <input type="email" name="email" placeholder="Email Address" required>
                    <input type="password" name="password" placeholder="Password" required>
                    <select name="role">
                        <option value="user">Regular Player</option>
                        <option value="admin">Admin Account</option>
                    </select>
                    <button type="submit" class="auth-btn">Create Account</button>
                </form>
                <p style="text-align:center; margin-top:15px; font-size:13px;">Already have an account? <a href="/login" style="color:#ffaa00; text-decoration: none;">Login</a></p>
            </div>
        <% } %>

        <% if (page === 'home' && user) { %>
            <div style="background:#131317; padding:12px; border-radius:8px; margin-bottom:15px; border:1px solid #25252b; display:flex; justify-content:space-between; align-items:center;">
                <div>
                    <span style="font-size:14px; font-weight:bold; color: #ccc;">Player: <b style="color: #fff;"><%= user.username %></b></span>
                    <p style="font-size:11px; color:#ffaa00;">ID: <%= user.userId %></p>
                </div>
                <span style="color:#00ff66; font-weight:bold;">रु <%= user.balance %></span>
            </div>

            <h3 style="margin-bottom:12px; font-size:14px; color:#ffaa00;">Active Tournaments</h3>
            <% matches.forEach(match => { %>
                <div class="match-card">
                    <h3><%= match.title %></h3>
                    <div class="match-detail-grid">
                        <div class="detail-item"><i class="fa-solid fa-map"></i> Map: <b><%= match.mapType %></b></div>
                        <div class="detail-item"><i class="fa-solid fa-users"></i> Type: <b><%= match.gameType %></b></div>
                        <div class="detail-item"><i class="fa-solid fa-trophy"></i> Prize: <b style="color:#00ff66;">रु <%= match.prize %></b></div>
                        <div class="detail-item"><i class="fa-solid fa-ticket"></i> Fee: <b style="color:#ff3366;">रु <%= match.fee %></b></div>
                    </div>
                    <% if (match.joinedPlayers && match.joinedPlayers.includes(user.username)) { %>
                        <button class="auth-btn" disabled>Already Joined</button>
                    <% } else { %>
                        <button class="auth-btn" onclick="openJoinModal('<%= match.id %>', '<%= match.title %>', '<%= match.fee %>', '<%= match.gameType %>')">Join Match</button>
                    <% } %>
                </div>
            <% }); %>
        <% } %>

        <% if (page === 'notifications' && user) { %>
            <h2 style="margin-bottom:15px; font-size:16px; color:#ffaa00;"><i class="fa-solid fa-bell"></i> Alerts Inbox</h2>
            <% if(!user.notifications || user.notifications.length === 0) { %> <p style="color:#666; text-align: center; margin-top: 20px;">No alerts received.</p> <% } %>
            <% user.notifications.reverse().forEach(n => { %>
                <div style="background:#131317; border:1px solid #25252b; border-left:4px solid #ffaa00; padding:12px; border-radius:8px; margin-bottom:10px;" id="inv-card-<%= n.id %>">
                    <p style="font-size:13px; color:#fff;"><%= n.text %></p>
                    <% if(n.type === 'team_invite') { %>
                    <div style="display:flex; gap:6px; margin-top:8px;">
                        <button onclick="handleInviteAction('<%= n.id %>', 'accept')" class="auth-btn" style="padding:6px 12px; font-size:11px; background:#00ff66; color:#000; width:auto;">Accept</button>
                        <button onclick="handleInviteAction('<%= n.id %>', 'decline')" class="auth-btn" style="padding:6px 12px; font-size:11px; background:#ff3366; color:#fff; width:auto;">Decline</button>
                    </div>
                    <% } %>
                </div>
            <% }); %>
        <% } %>

        <% if (page === 'payments' && user) { %>
            <h2 style="color:#ffaa00; margin-bottom:15px; font-size:16px;"><i class="fa-solid fa-wallet"></i> Wallet</h2>
            <div style="background:#131317; padding:20px; border-radius:10px; text-align:center; border:1px solid #25252b; margin-bottom: 20px;">
                <h1 style="color:#00ff66;">रु <%= user.balance %></h1>
            </div>
            <h3 style="font-size:14px; margin-bottom:10px; color:#ffaa00;">History</h3>
            <% user.history.reverse().forEach(h => { %>
                <div style="background:#131317; padding:10px; border-radius:6px; margin-bottom:6px; font-size:12px; border:1px solid #25252b;"><%= h %></div>
            <% }); %>
        <% } %>

        <% if (page === 'settings' && user) { %>
            <h2 style="color:#ffaa00; margin-bottom:15px; font-size:16px;"><i class="fa-solid fa-gear"></i> Settings</h2>
            <div style="background:#131317; padding:15px; border-radius:8px; border:1px solid #25252b;">
                <p style="margin-bottom: 8px;">Username: <b><%= user.username %></b></p>
                <p>Email: <b><%= user.email %></b></p>
            </div>
        <% } %>

    </div>
    
    <div class="bottom-nav">
        <a href="/home" class="nav-item <%= page === 'home'?'active':'' %>"><i class="fa-solid fa-house"></i>Home</a>
        <a href="/notifications" class="nav-item <%= page === 'notifications'?'active':'' %>"><i class="fa-solid fa-bell"></i>Alerts</a>
        <a href="/payments" class="nav-item <%= page === 'payments'?'active':'' %>"><i class="fa-solid fa-wallet"></i>Wallet</a>
        <a href="/settings" class="nav-item <%= page === 'settings'?'active':'' %>"><i class="fa-solid fa-gear"></i>Settings</a>
    </div>
    <% } %>

    <% if (page === 'admin' && user) { %>
        <div class="admin-layout">
            <div class="admin-sidebar">
                <a href="#" class="sidebar-icon active" id="sideBtnMatch" onclick="switchAdminTab('match')"><i class="fa-solid fa-trophy"></i></a>
                <a href="#" class="sidebar-icon" id="sideBtnMsg" onclick="switchAdminTab('msg')"><i class="fa-solid fa-paper-plane"></i></a>
                <div style="margin-top:auto; font-size:10px; text-align:center; color:#00ff66; font-weight:bold; margin-bottom:10px;">रु <%= user.balance %></div>
                <a href="/logout" class="sidebar-icon" style="color:#ff3366;"><i class="fa-solid fa-right-from-bracket"></i></a>
            </div>
            
            <div class="admin-main">
                
                <div id="deployMatchTab">
                    <h2 style="margin-bottom:15px; font-size: 20px;">Deploy New Match</h2>
                    <div style="background:#131317; padding:20px; border-radius:12px; border:1px solid #25252b; margin-bottom:25px;">
                        <form action="/admin/add-match" method="POST">
                            <input type="text" name="title" placeholder="Match Tournament Name" required style="width:100%; padding:12px; margin-bottom:12px; background:#1e1e24; border:1px solid #333; color:#fff; border-radius:6px;">
                            <div style="display:flex; gap:10px; margin-bottom:12px;">
                                <select name="gameMode" style="flex:1; padding:12px; background:#1e1e24; border:1px solid #333; color:#fff; border-radius:6px;"><option value="Classic TPP">Classic TPP</option><option value="TDM Rush">TDM Rush</option></select>
                                <select name="gameType" style="flex:1; padding:12px; background:#1e1e24; border:1px solid #333; color:#fff; border-radius:6px;"><option value="Solo">Solo</option><option value="Duo">Duo</option><option value="Squad">Squad</option></select>
                            </div>
                            <div style="display:flex; gap:10px; margin-bottom:12px;">
                                <input type="text" name="mapType" placeholder="Map Name" required style="flex:1; padding:12px; background:#1e1e24; border:1px solid #333; color:#fff; border-radius:6px;">
                                <input type="text" name="time" placeholder="Match Time (e.g. 7:00 pm)" required style="flex:1; padding:12px; background:#1e1e24; border:1px solid #333; border-radius:6px; color:#fff;">
                            </div>
                            <div style="display:flex; gap:10px; margin-bottom:15px;">
                                <input type="number" name="prize" placeholder="Prize Pool (Rs)" required style="flex:1; padding:12px; background:#1e1e24; border:1px solid #333; border-radius:6px; color:#fff;">
                                <input type="number" name="fee" placeholder="Entry Fee (Rs)" required style="flex:1; padding:12px; background:#1e1e24; border:1px solid #333; border-radius:6px; color:#fff;">
                            </div>
                            <input type="hidden" name="slots" value="100">
                            <button type="submit" class="auth-btn">Create Match</button>
                        </form>
                    </div>
                    
                    <h3 style="color:#ffaa00; margin-bottom:15px; font-size:16px;">Live Active Matches</h3>
                    <% matches.forEach(match => { %>
                        <div style="background:#131317; border-radius:12px; padding:16px; margin-bottom:15px; border:1px solid #25252b;">
                            <div style="display:flex; justify-content:space-between; align-items:flex-start;">
                                <div>
                                    <h4 style="font-size:16px; color:#fff;"><%= match.title %> [<span style="color:#00ff66;"><%= match.status.toUpperCase() %></span>]</h4>
                                    <p style="font-size:12px; color:#777; margin-top:2px;">Joined: <%= match.joinedPlayers ? match.joinedPlayers.length : 0 %> players</p>
                                </div>
                                <div style="display:flex; gap:5px;">
                                    <button class="auth-btn" style="padding:6px 10px; font-size:11px; background:#00bcd4; color:#fff; width:auto;" onclick="quickMessageTerminal()"><i class="fa-solid fa-envelope"></i> Message</button>
                                    <button class="auth-btn" style="padding:6px 10px; font-size:11px; background:#00ff66; color:#000; width:auto;"><i class="fa-solid fa-trophy"></i> Manage</button>
                                </div>
                            </div>
                        </div>
                    <% }); %>
                </div>

                <div id="messageTerminalTab" style="display:none;">
                    <h2 style="margin-bottom:15px; font-size:20px;">Advanced Message Sent Terminal</h2>
                    
                    <div class="toggle-btn-grp">
                        <button class="toggle-tab-btn active" id="tabBtnSingle" onclick="setTerminalTarget('single')"><i class="fa-solid fa-user"></i> Single User</button>
                        <button class="toggle-tab-btn" id="tabBtnMultiple" onclick="setTerminalTarget('multiple')"><i class="fa-solid fa-users"></i> Multiple Users</button>
                    </div>

                    <div style="background:#131317; padding:20px; border-radius:12px; border:1px solid #25252b;">
                        <div id="adminSearchUserSection">
                            <label style="font-size:12px; color:#aaa; display:block; margin-bottom:5px;">Search / Filter Users:</label>
                            <input type="text" id="adminTargetUserSearch" placeholder="Type to search users..." onkeyup="adminSearchUserDb()" style="width:100%; padding:12px; background:#1e1e24; border:1px solid #333; color:#fff; border-radius:6px; margin-bottom:12px;">
                            <div class="search-results" id="adminSearchResultsBox" style="margin-top:-10px; margin-bottom:12px;"></div>
                            
                            <div id="selectedAdminUserContainer" style="display:none; margin-bottom:15px; background:#1e1e24; padding:10px; border-radius:6px; border:1px solid #333;">
                                <span style="font-size:13px; color:#ffaa00;" id="selectedAdminUserNameLabel">None Selected</span>
                            </div>
                        </div>

                        <label style="font-size:12px; color:#aaa; display:block; margin-bottom:5px;">Dispatch Action Type:</label>
                        <select id="adminActionDropdown" style="width:100%; padding:12px; background:#1e1e24; border:1px solid #333; color:#fff; border-radius:6px; margin-bottom:15px;">
                            <option value="notif"><i class="fa-solid fa-comment"></i> Send Notification Message</option>
                        </select>

                        <label style="font-size:12px; color:#aaa; display:block; margin-bottom:5px;">Message Field:</label>
                        <textarea id="adminAlertTextArea" placeholder="Type notification alert message..." style="width:100%; height:80px; padding:12px; background:#1e1e24; border:1px solid #333; color:#fff; border-radius:6px; margin-bottom:15px; resize:none; font-family: inherit;"></textarea>
                        
                        <button class="auth-btn" onclick="dispatchAdminPackage()">DISPATCH PACKAGE</button>
                    </div>
                </div>

            </div>
        </div>
    <% } %>

    <script>
        let selectedMatchId = null;
        let selectedType = 'Solo';
        let allowedSlots = 0;
        let invitationList = [];
        
        // Admin Terminal Variables
        let terminalMode = 'single';
        let adminSelectedUserId = null;

        function showToast(msg) {
            const t = document.getElementById('actionToast');
            document.getElementById('toastMsg').innerText = msg;
            t.classList.add('show');
            setTimeout(() => t.classList.remove('show'), 3000);
        }

        function switchAdminTab(tab) {
            const mTab = document.getElementById('deployMatchTab');
            const msgTab = document.getElementById('messageTerminalTab');
            const sideMatch = document.getElementById('sideBtnMatch');
            const sideMsg = document.getElementById('sideBtnMsg');

            if(tab === 'msg') {
                mTab.style.display = 'none';
                msgTab.style.display = 'block';
                sideMatch.classList.remove('active');
                sideMsg.classList.add('active');
            } else {
                mTab.style.display = 'block';
                msgTab.style.display = 'none';
                sideMatch.classList.add('active');
                sideMsg.classList.remove('active');
            }
        }

        function setTerminalTarget(mode) {
            terminalMode = mode;
            const singleBtn = document.getElementById('tabBtnSingle');
            const multiBtn = document.getElementById('tabBtnMultiple');
            const searchSec = document.getElementById('adminSearchUserSection');

            if(mode === 'multiple') {
                singleBtn.classList.remove('active');
                multiBtn.classList.add('active');
                searchSec.style.display = 'none';
            } else {
                singleBtn.classList.add('active');
                multiBtn.classList.remove('active');
                searchSec.style.display = 'block';
            }
        }

        function adminSearchUserDb() {
            const q = document.getElementById('adminTargetUserSearch').value;
            const box = document.getElementById('adminSearchResultsBox');
            if(q.length < 2) { box.style.display = 'none'; return; }

            fetch(`/api/search-users?q=${encodeURIComponent(q)}`)
            .then(res => res.json())
            .then(users => {
                if(users.length === 0) { box.innerHTML = '<div style="padding:10px; color:#666; font-size:12px;">No users found.</div>'; }
                else {
                    box.innerHTML = users.map(u => `
                        <div class="search-user-row" onclick="selectUserForAdminTerminal('${u.id}', '${u.username}', '${u.userId}')">
                            <span>${u.username} (ID: ${u.userId})</span><i class="fa-solid fa-check" style="color:#00ff66;"></i>
                        </div>
                    `).join('');
                }
                box.style.display = 'block';
            });
        }

        function selectUserForAdminTerminal(id, username, userId) {
            adminSelectedUserId = id;
            document.getElementById('adminSearchResultsBox').style.display = 'none';
            document.getElementById('adminTargetUserSearch').value = "";
            document.getElementById('selectedAdminUserContainer').style.display = 'block';
            document.getElementById('selectedAdminUserNameLabel').innerHTML = `<i class="fa-solid fa-user"></i> Target: <b>${username} (ID: ${userId})</b>`;
        }

        function dispatchAdminPackage() {
            const msg = document.getElementById('adminAlertTextArea').value;
            if(!msg) return showToast("Please type a message!");
            if(terminalMode === 'single' && !adminSelectedUserId) return showToast("Please select a user first!");

            fetch('/admin/send-alert', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    targetType: terminalMode,
                    targetUserId: adminSelectedUserId,
                    messageText: msg
                })
            }).then(res => res.json()).then(res => {
                showToast(res.message);
                if(res.success) {
                    document.getElementById('adminAlertTextArea').value = "";
                    document.getElementById('selectedAdminUserContainer').style.display = 'none';
                    adminSelectedUserId = null;
                }
            });
        }

        function quickMessageTerminal() {
            switchAdminTab('msg');
        }

        function openJoinModal(id, title, fee, gameType) {
            selectedMatchId = id;
            selectedType = gameType;
            invitationList = [];
            document.getElementById('selectedPlayersBox').innerHTML = "";
            document.getElementById('playerSearchInput').value = "";
            document.getElementById('mDesc').innerHTML = `Are you sure you want to join <b>${title}</b>?<br><span style="color:#ff3366; font-size:12px;">रु ${fee} will be deducted from your wallet balance.</span>`;
            
            const workflow = document.getElementById('inviteWorkflowSection');
            const actionBtns = document.getElementById('modalActionButtons');

            if(gameType === 'Duo' || gameType === 'Squad') {
                allowedSlots = (gameType === 'Duo') ? 1 : 3;
                workflow.style.display = 'block';
                actionBtns.innerHTML = `
                    <button class="auth-btn" onclick="sendTeamInvites()">Yes, Invite & Join Match</button>
                    <button class="auth-btn" style="background:#222; color:#ccc; margin-top:5px;" onclick="joinDirectRandoms()">Yes, Play with Randoms</button>
                `;
            } else {
                workflow.style.display = 'none';
                actionBtns.innerHTML = `<button class="auth-btn" onclick="joinDirectRandoms()">Yes, Join Match</button>`;
            }
            document.getElementById('joinModal').classList.add('open');
        }

        function fetchPlayersFromDb() {
            const q = document.getElementById('playerSearchInput').value;
            const box = document.getElementById('searchResultsBox');
            if(q.length < 2) { box.style.display = 'none'; return; }

            fetch(`/api/search-users?q=${encodeURIComponent(q)}`)
            .then(res => res.json())
            .then(users => {
                if(users.length === 0) { box.innerHTML = '<div style="padding:10px; color:#666; font-size:12px;">No player found.</div>'; }
                else {
                    box.innerHTML = users.map(u => `
                        <div class="search-user-row" onclick="selectPlayerForInvite('${u.id}', '${u.username}')">
                            <span>${u.username} (${u.userId})</span><i class="fa-solid fa-plus" style="color:#ffaa00;"></i>
                        </div>
                    `).join('');
                }
                box.style.display = 'block';
            });
        }

        function selectPlayerForInvite(id, username) {
            document.getElementById('searchResultsBox').style.display = 'none';
            document.getElementById('playerSearchInput').value = "";
            if(invitationList.some(p => p.id === id)) return showToast("Player already added!");
            if(invitationList.length >= allowedSlots) return showToast(`Max ${allowedSlots} teammates.`);
            invitationList.push({ id, username });
            document.getElementById('selectedPlayersBox').innerHTML += `<div class="selected-pill">${username}</div>`;
        }

        function sendTeamInvites() {
            if(invitationList.length === 0) return showToast("Please search & add teammates!");
            fetch('/api/invite-team', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ matchId: selectedMatchId, targetUserIds: invitationList.map(p => p.id) })
            }).then(res => res.json()).then(res => {
                showToast(res.message);
                if(res.success) joinDirectRandoms();
            });
        }

        function joinDirectRandoms() {
            closeModal();
            fetch('/join-match', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ matchId: selectedMatchId })
            }).then(res => res.json()).then(res => {
                showToast(res.message);
                if(res.success) setTimeout(() => location.reload(), 1500);
            });
        }

        function handleInviteAction(notifId, action) {
            fetch('/api/invitation-action', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ notifId, action })
            }).then(res => res.json()).then(res => {
                showToast(res.message);
                document.getElementById(`inv-card-${notifId}`).remove();
            });
        }

        function closeModal() { document.getElementById('joinModal').classList.remove('open'); }
    </script>
</body>
</html>

