require('dotenv').config();
const express = require('express');
const path = require('path');
const session = require('express-session');
const { createClient } = require('@supabase/supabase-js');

const app = express();
const PORT = process.env.PORT || 3000;

app.set('view engine', 'ejs');
app.set('views', path.join(__dirname, 'views'));

app.use(express.urlencoded({ extended: true }));
app.use(express.json());
app.use(session({
    secret: process.env.SESSION_SECRET || 'tournament_secret_key',
    resave: false,
    saveUninitialized: false
}));

const SUPABASE_URL = 'https://qbifyikxxdkdxxgklwsm.supabase.co';
const SUPABASE_KEY = 'sb_publishable_cjITJDWY28CJbh2KRchMgw_HXKZoFJL';

const supabase = createClient(
    SUPABASE_URL,
    SUPABASE_KEY
);

// Helper to generate 10-digit Unique identity numbers
function generateTenDigitId() {
    return Math.floor(1000000000 + Math.random() * 9000000000).toString();
}

function requireLogin(req, res, next) {
    if (!req.session.userId) return res.redirect('/login');
    next();
}

async function requireAdmin(req, res, next) {
    if (!req.session.userId || req.session.role !== 'admin') {
        return res.status(403).json({ success: false, message: 'Admin Access Denied!' });
    }
    next();
}

function isPlayerInMatch(teams, username) {
    if (!teams || !Array.isArray(teams)) return false;
    return teams.some(t => t && t.players && t.players.includes(username));
}

function countTotalPlayers(teams) {
    if (!teams || !Array.isArray(teams)) return 0;
    let count = 0;
    teams.forEach(t => {
        if (t && t.players && Array.isArray(t.players)) {
            t.players.forEach(p => {
                if (p !== 'Open' && !p.startsWith('Invited:')) count++;
            });
        }
    });
    return count;
}

app.get('/', (req, res) => res.redirect('/login'));

app.get('/login', (req, res) => {
    res.render('index', { page: 'login', error: null, user: null, matches: [], users: [], unreadNotifs: 0 });
});

app.get('/register', (req, res) => {
    res.render('index', { page: 'register', error: null, user: null, matches: [], users: [], unreadNotifs: 0 });
});

app.post('/register', async (req, res) => {
    try {
        const { username, email, password, role } = req.body;
        const { data: exist } = await supabase.from('users').select('*').eq('email', email).maybeSingle();
        if(exist) return res.render('index', { page: 'register', error: 'Email already registered!', user: null, matches: [], users: [], unreadNotifs: 0 });

        const userRole = role === 'admin' ? 'admin' : 'user';
        const uniqueUID = generateTenDigitId();
        
        await supabase.from('users').insert([{
            userId: uniqueUID,
            username,
            email,
            password,
            role: userRole,
            balance: userRole === 'admin' ? 999999 : 500000,
            isBanned: false,
            history: [],
            notifications: []
        }]);

        res.render('index', { page: 'login', error: 'Registration Success! Please Login.', user: null, matches: [], users: [], unreadNotifs: 0 });
    } catch (err) { 
        res.render('index', { page: 'register', error: err.message, user: null, matches: [], users: [], unreadNotifs: 0 }); 
    }
});

app.post('/login', async (req, res) => {
    const { email, password } = req.body;
    const { data: user } = await supabase.from('users').select('*').eq('email', email).eq('password', password).maybeSingle();
    
    if (user) {
        if (user.isBanned) return res.render('index', { page: 'login', error: 'This account is Banned!', user: null, matches: [], users: [], unreadNotifs: 0 });
        req.session.userId = user.id;
        req.session.username = user.username;
        req.session.role = user.role;
        if (user.role === 'admin') res.redirect('/admin');
        else res.redirect('/home');
    } else { 
        res.render('index', { page: 'login', error: 'Wrong Email or Password!', user: null, matches: [], users: [], unreadNotifs: 0 }); 
    }
});

app.get('/logout', (req, res) => { req.session.destroy(); res.redirect('/login'); });

app.get('/home', requireLogin, async (req, res) => {
    const { data: user } = await supabase.from('users').select('*').eq('id', req.session.userId).maybeSingle();
    if(!user || user.isBanned) { req.session.destroy(); return res.redirect('/login'); }
    const { data: matches } = await supabase.from('matches').select('*').eq('status', 'active');
    
    const unreadNotifs = (user.notifications || []).filter(n => !n.isRead).length;
    res.render('index', { page: 'home', user, matches: matches || [], users: [], unreadNotifs, countTotalPlayers });
});

app.get('/notifications', requireLogin, async (req, res) => {
    const { data: user } = await supabase.from('users').select('*').eq('id', req.session.userId).maybeSingle();
    
    let notifs = user.notifications || [];
    notifs = notifs.map(n => ({ ...n, isRead: true }));
    await supabase.from('users').update({ notifications: notifs }).eq('id', user.id);

    res.render('index', { page: 'notifications', user, matches: [], users: [], unreadNotifs: 0 });
});

app.get('/payments', requireLogin, async (req, res) => {
    const { data: user } = await supabase.from('users').select('*').eq('id', req.session.userId).maybeSingle();
    const unreadNotifs = (user.notifications || []).filter(n => !n.isRead).length;
    res.render('index', { page: 'payments', user, matches: [], users: [], unreadNotifs });
});

app.get('/settings', requireLogin, async (req, res) => {
    const { data: user } = await supabase.from('users').select('*').eq('id', req.session.userId).maybeSingle();
    const unreadNotifs = (user.notifications || []).filter(n => !n.isRead).length;
    res.render('index', { page: 'settings', user, matches: [], users: [], unreadNotifs });
});

app.get('/api/search-users', requireLogin, async (req, res) => {
    const query = req.query.q ? req.query.q.toLowerCase() : '';
    if(!query) return res.json([]);
    const { data: allUsers } = await supabase.from('users').select('id, username, userId').eq('role', 'user');
    const filtered = allUsers.filter(u => u.username.toLowerCase().includes(query) || (u.userId && u.userId.includes(query)));
    res.json(filtered.slice(0, 5));
});

app.post('/join-match', requireLogin, async (req, res) => {
    const { data: user } = await supabase.from('users').select('*').eq('id', req.session.userId).maybeSingle();
    const { data: match } = await supabase.from('matches').select('*').eq('id', Number(req.body.matchId)).maybeSingle();
    
    if(!match) return res.json({ success: false, message: 'Match not found!' });
    let teams = match.joinedPlayers || [];
    
    if (isPlayerInMatch(teams, user.username)) {
        return res.json({ success: false, message: 'Already joined!' });
    }

    const currentTotal = countTotalPlayers(teams);
    if (currentTotal >= match.slots) return res.json({ success: false, message: 'Match Full!' });
    if (user.balance < match.fee) return res.json({ success: false, message: 'Low Balance!' });

    const maxTeamSize = match.gameType === 'Solo' ? 1 : (match.gameType === 'Duo' ? 2 : 4);
    let assigned = false;

    if (match.gameType !== 'Solo') {
        for (let team of teams) {
            if (team && team.players && Array.isArray(team.players)) {
                let openIndex = team.players.indexOf('Open');
                if (openIndex !== -1) {
                    team.players[openIndex] = user.username;
                    assigned = true;
                    break;
                }
            }
        }
    }

    if (!assigned) {
        let newTeamPlayers = [user.username];
        for (let i = 1; i < maxTeamSize; i++) {
            newTeamPlayers.push('Open');
        }
        teams.push({
            teamId: 'T_' + Date.now() + Math.random().toString(36).substr(2, 4),
            players: newTeamPlayers
        });
    }

    let updatedHistory = user.history || [];
    updatedHistory.push(`Joined Match: ${match.title} (-रु ${match.fee})`);
    
    let notifs = user.notifications || [];
    notifs.push({
        id: 'join_' + Date.now(),
        type: 'match_joined',
        text: `✅ Success: You have joined '${match.title}' successfully!`,
        isRead: false,
        date: new Date()
    });

    await supabase.from('users').update({ balance: user.balance - match.fee, history: updatedHistory, notifications: notifs }).eq('id', user.id);
    await supabase.from('matches').update({ joinedPlayers: teams }).eq('id', match.id);
    
    res.json({ success: true, message: 'Successfully joined match!' });
});

app.post('/api/invite-team', requireLogin, async (req, res) => {
    const { matchId, targetUserIds } = req.body;
    const { data: hostUser } = await supabase.from('users').select('*').eq('id', req.session.userId).maybeSingle();
    const { data: match } = await supabase.from('matches').select('*').eq('id', Number(matchId)).maybeSingle();

    if(!match) return res.json({ success: false, message: 'Match not found.' });
    let teams = match.joinedPlayers || [];

    if (isPlayerInMatch(teams, hostUser.username)) {
        return res.json({ success: false, message: 'You are already in this match!' });
    }

    const maxTeamSize = match.gameType === 'Solo' ? 1 : (match.gameType === 'Duo' ? 2 : 4);
    
    let newTeamPlayers = [hostUser.username];

    for (let targetId of targetUserIds) {
        const { data: targetUser } = await supabase.from('users').select('username').eq('id', targetId).maybeSingle();
        if (targetUser) {
            newTeamPlayers.push(`Invited:${targetUser.username}`);
        }
    }

    while (newTeamPlayers.length < maxTeamSize) {
        newTeamPlayers.push('Open');
    }

    const newTeamId = 'T_' + Date.now();
    teams.push({ teamId: newTeamId, players: newTeamPlayers });
    await supabase.from('matches').update({ joinedPlayers: teams }).eq('id', match.id);

    for(let targetId of targetUserIds) {
        const { data: targetUser } = await supabase.from('users').select('*').eq('id', targetId).maybeSingle();
        if(targetUser) {
            let targetNotifs = targetUser.notifications || [];
            targetNotifs.push({
                id: 'inv_' + Date.now() + Math.random().toString(36).substr(2, 3),
                type: 'team_invite',
                matchId: match.id,
                teamId: newTeamId,
                matchTitle: match.title,
                fee: match.fee,
                host: hostUser.username,
                text: `🎮 Invite: ${hostUser.username} invited you to join team for '${match.title}'`,
                isRead: false,
                date: new Date()
            });
            await supabase.from('users').update({ notifications: targetNotifs }).eq('id', targetUser.id);
        }
    }
    res.json({ success: true, message: 'Invitation requests sent!' });
});

app.post('/api/invitation-action', requireLogin, async (req, res) => {
    const { notifId, action } = req.body;
    const { data: user } = await supabase.from('users').select('*').eq('id', req.session.userId).maybeSingle();
    
    let notifs = user.notifications || [];
    const invitation = notifs.find(n => n.id === notifId);
    if(!invitation) return res.json({ success: false, message: 'Invitation not found.' });

    notifs = notifs.filter(n => n.id !== notifId);
    const { data: match } = await supabase.from('matches').select('*').eq('id', Number(invitation.matchId)).maybeSingle();
    const { data: hostUser } = await supabase.from('users').select('*').eq('username', invitation.host).maybeSingle();

    if(!match) {
        await supabase.from('users').update({ notifications: notifs }).eq('id', user.id);
        return res.json({ success: false, message: 'Match no longer exists.' });
    }

    let teams = match.joinedPlayers || [];
    let team = teams.find(t => t.teamId === invitation.teamId);

    if (action === 'accept') {
        if (isPlayerInMatch(teams, user.username)) {
            await supabase.from('users').update({ notifications: notifs }).eq('id', user.id);
            return res.json({ success: false, message: 'Already joined in this match!' });
        }
        if (user.balance < invitation.fee) return res.json({ success: false, message: 'Low balance!' });

        if (team && team.players && Array.isArray(team.players)) {
            let idx = team.players.indexOf(`Invited:${user.username}`);
            if (idx !== -1) {
                team.players[idx] = user.username;
            } else {
                let openIdx = team.players.indexOf('Open');
                if (openIdx !== -1) team.players[openIdx] = user.username;
                else return res.json({ success: false, message: 'Team is already full!' });
            }
        }

        let hist = user.history || [];
        hist.push(`Accepted Invite: ${match.title} (-रु ${invitation.fee})`);

        if (hostUser) {
            let hostNotifs = hostUser.notifications || [];
            hostNotifs.push({
                id: 'act_' + Date.now(),
                type: 'invite_accepted',
                text: `🤝 ${user.username} accepted your invitation for '${match.title}'!`,
                isRead: false,
                date: new Date()
            });
            await supabase.from('users').update({ notifications: hostNotifs }).eq('id', hostUser.id);
        }

        await supabase.from('matches').update({ joinedPlayers: teams }).eq('id', match.id);
        await supabase.from('users').update({ balance: user.balance - invitation.fee, history: hist, notifications: notifs }).eq('id', user.id);
        return res.json({ success: true, message: 'Successfully joined team!' });
    } else {
        if (team && team.players && Array.isArray(team.players)) {
            let idx = team.players.indexOf(`Invited:${user.username}`);
            if (idx !== -1) team.players[idx] = 'Open';
        }
        if (hostUser) {
            let hostNotifs = hostUser.notifications || [];
            hostNotifs.push({
                id: 'act_' + Date.now(),
                type: 'invite_declined',
                text: `❌ ${user.username} declined your invitation for '${invitation.matchTitle}'`,
                isRead: false,
                date: new Date()
            });
            await supabase.from('users').update({ notifications: hostNotifs }).eq('id', hostUser.id);
        }
        await supabase.from('matches').update({ joinedPlayers: teams }).eq('id', match.id);
        await supabase.from('users').update({ notifications: notifs }).eq('id', user.id);
        return res.json({ success: true, message: 'Invitation declined.' });
    }
});

app.get('/admin', requireLogin, async (req, res) => {
    if (req.session.role !== 'admin') return res.redirect('/login');
    const { data: user } = await supabase.from('users').select('*').eq('id', req.session.userId).maybeSingle();
    const { data: matches } = await supabase.from('matches').select('*').order('id', { ascending: false });
    const { data: users } = await supabase.from('users').select('*').eq('role', 'user').order('id', { ascending: false });
    res.render('index', { page: 'admin', matches: matches || [], users: users || [], user, unreadNotifs: 0, countTotalPlayers });
});

// ROUTE TO MIGRATE OLD PLAYERS AND GENERATE UNIQUE 10-DIGIT IDENTITY NUMBERS
app.get('/admin/migrate-users', requireAdmin, async (req, res) => {
    try {
        const { data: allUsers, error: fetchErr } = await supabase.from('users').select('*');
        if (fetchErr) throw fetchErr;

        let updatedCount = 0;
        for (let u of allUsers) {
            if (!u.userId) {
                const uniqueUID = generateTenDigitId();
                const { error: updateErr } = await supabase.from('users').update({ userId: uniqueUID }).eq('id', u.id);
                if (!updateErr) updatedCount++;
            }
        }
        res.json({ success: true, message: `Migration done! Added UIDs to ${updatedCount} old users.` });
    } catch (err) { 
        res.status(500).json({ success: false, message: err.message }); 
    }
});

app.post('/admin/add-match', requireAdmin, async (req, res) => {
    const { title, gameMode, gameType, mapType, time, prize, fee, slots } = req.body;
    await supabase.from('matches').insert([{
        title, gameMode, gameType, mapType, time, 
        prize: Number(prize), fee: Number(fee), slots: Number(slots),
        joinedPlayers: [], status: 'active'
    }]);
    res.redirect('/admin');
});

app.post('/admin/update-match-status', requireAdmin, async (req, res) => {
    try {
        const { matchId, status } = req.body;
        await supabase.from('matches').update({ status }).eq('id', Number(matchId));
        res.json({ success: true, message: `Match status updated to ${status}!` });
    } catch (err) { res.json({ success: false, message: err.message }); }
});

// ROUTE FOR RESOLVING AND SETTING MATCH WINNERS (NEW)
app.post('/admin/resolve-match', requireAdmin, async (req, res) => {
    try {
        const { matchId, first, second, third } = req.body;
        const { data: match } = await supabase.from('matches').select('*').eq('id', Number(matchId)).maybeSingle();
        if (!match) return res.json({ success: false, message: "Match missing in database." });

        let teams = match.joinedPlayers || [];
        teams.forEach(t => {
            if(t.teamId === first) t.placement = 1;
            else if(t.teamId === second && second !== "") t.placement = 2;
            else if(t.teamId === third && third !== "") t.placement = 3;
            else t.placement = null; // Re-zero any unmarked
        });

        await supabase.from('matches').update({ status: 'completed', joinedPlayers: teams }).eq('id', Number(matchId));
        res.json({ success: true, message: "Match completed and winners logged successfully!" });

    } catch(err) {
        res.json({ success: false, message: err.message });
    }
});

// ROUTE FOR ADVANCED NOTIFICATION / TOPUP DELIVERY COMMAND (NEW)
app.post('/admin/advanced-action', requireAdmin, async (req, res) => {
    try {
        const { targetMode, selectedUserIds, matchId, matchGroup, rewardAmount, messageText } = req.body;
        let targetDbUserIds = [];

        if (targetMode === 'manual') {
            targetDbUserIds = selectedUserIds || [];
        } else if (targetMode === 'match') {
            const { data: match } = await supabase.from('matches').select('*').eq('id', Number(matchId)).maybeSingle();
            if (!match) return res.json({ success: false, message: 'Match data not found.' });

            let teams = match.joinedPlayers || [];
            let targetUsernames = [];

            teams.forEach(t => {
                let includeTeam = false;
                if (matchGroup === 'all') {
                    includeTeam = true;
                } else if (matchGroup === 'winners') {
                    if(t.placement && t.placement > 0) includeTeam = true;
                } else if (matchGroup === 'losers') {
                    if(!t.placement || t.placement === 0) includeTeam = true;
                }

                if (includeTeam) {
                    t.players.forEach(p => {
                        if (p !== 'Open' && !p.startsWith('Invited:')) {
                            if(!targetUsernames.includes(p)) targetUsernames.push(p);
                        }
                    });
                }
            });

            if (targetUsernames.length > 0) {
                const { data: dbUsers } = await supabase.from('users').select('id, username').eq('role', 'user');
                targetUsernames.forEach(username => {
                    const matched = dbUsers.find(u => u.username === username);
                    if(matched && !targetDbUserIds.includes(matched.id)) targetDbUserIds.push(matched.id);
                });
            }
        }

        if(targetDbUserIds.length === 0) return res.json({ success: false, message: 'Strategy resulted in 0 players. Target someone!' });
        if(!messageText && !rewardAmount) return res.json({ success: false, message: 'Provide either a balance topup amount or a message.' });

        const amountNum = Number(rewardAmount) || 0;

        for (let uid of targetDbUserIds) {
            const { data: user } = await supabase.from('users').select('*').eq('id', uid).maybeSingle();
            if(user) {
                let notifs = user.notifications || [];
                let hist = user.history || [];
                let newBalance = Number(user.balance);

                if (amountNum > 0) {
                    newBalance += amountNum;
                    hist.push(`Prize/Reward Deposit: +रु ${amountNum}`);
                    notifs.push({
                        id: 'rew_' + Date.now() + Math.random().toString(36).substr(2, 4),
                        type: 'wallet_topup',
                        text: `🏆 Balance Addition: Admin deposited रु ${amountNum} into your account.`,
                        isRead: false,
                        date: new Date()
                    });
                }

                if (messageText && messageText.trim() !== '') {
                    notifs.push({
                        id: 'msg_' + Date.now() + Math.random().toString(36).substr(2, 4),
                        type: 'admin_alert',
                        text: `📣 Admin Message: ${messageText.trim()}`,
                        isRead: false,
                        date: new Date()
                    });
                }

                await supabase.from('users').update({ balance: newBalance, history: hist, notifications: notifs }).eq('id', user.id);
            }
        }

        res.json({ success: true, message: `Dispatched successfuly to ${targetDbUserIds.length} players.` });

    } catch(err) {
        res.json({ success: false, message: err.message });
    }
});


app.post('/admin/delete-match', requireAdmin, async (req, res) => {
    try {
        const { matchId } = req.body;
        const { data: match } = await supabase.from('matches').select('*').eq('id', Number(matchId)).maybeSingle();
        if (!match) return res.json({ success: false, message: 'Match not found!' });

        let teams = match.joinedPlayers || [];
        const fee = Number(match.fee);

        if (teams.length > 0 && fee > 0 && match.status !== 'completed') {
            let uniquePlayers = new Set();
            teams.forEach(t => {
                if (t && t.players && Array.isArray(t.players)) {
                    t.players.forEach(p => {
                        if (p !== 'Open' && !p.startsWith('Invited:')) uniquePlayers.add(p);
                    });
                }
            });

            for (let username of uniquePlayers) {
                const { data: pUser } = await supabase.from('users').select('*').eq('username', username).maybeSingle();
                if (pUser) {
                    let hist = pUser.history || [];
                    hist.push(`Refund: ${match.title} Cancelled (+रु ${fee})`);
                    let targetNotifs = pUser.notifications || [];
                    targetNotifs.push({
                        id: 'ref_' + Date.now(),
                        type: 'match_cancelled',
                        text: `⚠️ Match Cancelled: '${match.title}' has been cancelled by admin. Fees refunded.`,
                        isRead: false,
                        date: new Date()
                    });
                    await supabase.from('users').update({ balance: Number(pUser.balance) + fee, history: hist, notifications: targetNotifs }).eq('id', pUser.id);
                }
            }
        }
        await supabase.from('matches').delete().eq('id', Number(matchId));
        res.json({ success: true, message: 'Match deleted successfully!' });
    } catch (err) { res.json({ success: false, message: err.message }); }
});

app.post('/admin/user-topup', requireAdmin, async (req, res) => {
    try {
        const { userId, amount } = req.body;
        const { data: targetUser } = await supabase.from('users').select('*').eq('id', Number(userId)).maybeSingle();
        if(!targetUser) return res.json({ success: false, message: 'User not found!' });

        let hist = targetUser.history || [];
        hist.push(`Admin Topup: +रु ${amount}`);
        let targetNotifs = targetUser.notifications || [];
        targetNotifs.push({
            id: 'top_' + Date.now(),
            type: 'wallet_topup',
            text: `💰 Wallet Balance Updated: Admin added रु ${amount} to your wallet.`,
            isRead: false,
            date: new Date()
        });
        
        await supabase.from('users').update({
            balance: Number(targetUser.balance) + Number(amount),
            history: hist,
            notifications: targetNotifs
        }).eq('id', targetUser.id);

        res.json({ success: true, message: `Successfully added रु ${amount} to ${targetUser.username}'s wallet!` });
    } catch (err) { res.json({ success: false, message: err.message }); }
});

app.post('/admin/user-ban-toggle', requireAdmin, async (req, res) => {
    try {
        const { userId, isBanned } = req.body;
        await supabase.from('users').update({ isBanned: isBanned }).eq('id', Number(userId));
        res.json({ success: true, message: isBanned ? 'User Account Banned!' : 'User Account Restored!' });
    } catch (err) { res.json({ success: false, message: err.message }); }
});

app.listen(PORT, () => console.log(`🚀 Server connected smoothly on port ${PORT}`));
