import { computed, reactive, ref, watch } from 'vue'
import { audioEngine } from '../utils/audioEngine'

const STORAGE_KEY = 'guchii_year_end_console_v2'

const DEPARTMENTS = ['研發部門', '製造一課', '製造二課', '品保部門', '內服部門', '業務及財務部門']
const SURNAMES = ['陳', '林', '黃', '張', '李', '王', '吳', '劉', '蔡', '楊', '許', '鄭', '謝', '郭', '洪', '邱', '曾', '廖', '賴', '徐']
const GIVEN_NAMES = [
  '志明', '雅婷', '冠宇', '怡君', '宗翰', '佳穎', '柏翰', '詩涵', '家豪', '宜庭',
  '承恩', '思穎', '宇軒', '佩珊', '建宏', '雅雯', '俊傑', '欣怡', '明哲', '婉婷',
  '子軒', '心怡', '冠廷', '郁婷', '柏宇', '靜怡', '彥廷', '家瑜', '威廷', '品妤',
]

export function generateMock120Employees() {
  const list = []
  for (let i = 1; i <= 120; i++) {
    const id = `A${String(i).padStart(3, '0')}`
    const dept = DEPARTMENTS[(i - 1) % DEPARTMENTS.length]
    const surname = SURNAMES[(i - 1) % SURNAMES.length]
    const given = GIVEN_NAMES[Math.floor((i - 1) / 4) % GIVEN_NAMES.length]
    list.push({
      id,
      dept,
      name: `${surname}${given}`,
      musicFile: `${id}.mp3`,
    })
  }
  return list
}

export function generateDefaultTables(count = 12) {
  const list = []
  for (let i = 1; i <= count; i++) {
    const num = String(i).padStart(2, '0')
    list.push({
      id: `T${num}`,
      dept: '上台伴舞桌次',
      name: `第 ${num} 桌`,
    })
  }
  return list
}

function getDefaultPrizes() {
  return [
    { id: 'p-grand', name: '👑 董事長特等獎', reward: '現金 NT$ 88,888', cashValue: 88888, totalQuota: 1, drawCount: 1 },
    { id: 'p-1', name: '🥇 榮耀頭獎', reward: '現金 NT$ 30,000', cashValue: 30000, totalQuota: 2, drawCount: 1 },
    { id: 'p-2', name: '🥈 幸運二獎', reward: '現金 NT$ 12,000', cashValue: 12000, totalQuota: 5, drawCount: 1 },
    { id: 'p-3', name: '🥉 歡樂三獎', reward: '現金 NT$ 6,000', cashValue: 6000, totalQuota: 10, drawCount: 5 },
    { id: 'p-4', name: '🎁 陽光普獎', reward: '現金 NT$ 2,000', cashValue: 2000, totalQuota: 20, drawCount: 5 },
  ]
}

function getDefaultDecibelTiers() {
  return [
    { minDb: 125, cashValue: 1000, label: '🔥 掀翻屋頂（GUCHII 極致威力）' },
    { minDb: 115, cashValue: 800, label: '⚡ 震撼全場（整棟樓都在震動）' },
    { minDb: 95, cashValue: 600, label: '🌱 氣勢非凡（種子已經發芽）' },
    { minDb: 80, cashValue: 300, label: '📢 熱血沸騰勇者' },
    { minDb: 60, cashValue: 200, label: '🎤 勇氣參加獎' },
  ]
}

function getDefaultOathDepts() {
  return [
    {
      id: 'dept-rd',
      icon: '💡',
      name: '研發部門',
      title: '最有擔當',
      intro: '報告邱先生、林先生與總經理！我們是最有擔當的研發部！',
      goal: '新的一年，我們保證會攻克冷卻市場，拿下伺服器關鍵新專利！',
      toasted: false,
    },
    {
      id: 'dept-mfg1',
      icon: '⚙️',
      name: '製造一課',
      title: '使命必達',
      intro: '報告邱先生、林先生與總經理！我們是使命必達的製造一課！',
      goal: '新的一年，我們保證會產能全開、高良率，全面達成 EIP 年度目標！',
      toasted: false,
    },
    {
      id: 'dept-mfg2',
      icon: '🔧',
      name: '製造二課',
      title: '質量保證',
      intro: '報告邱先生、林先生與總經理！我們是質量保證的製造二課！',
      goal: '新的一年，我們保證會極致優化、良率拔尖，伺服器產能直接翻倍！',
      toasted: false,
    },
    {
      id: 'dept-qa',
      icon: '🛡️',
      name: '品保部門',
      title: '最可靠',
      intro: '報告邱先生、林先生與總經理！我們是最可靠的品保守門員！',
      goal: '新的一年，我們保證會客訴歸零，達成 99.9% 卓越良率！',
      toasted: false,
    },
    {
      id: 'dept-admin',
      icon: '🤝',
      name: '內服部門',
      title: '最溫暖',
      intro: '報告邱先生、林先生與總經理！我們是最溫暖的內服後盾！',
      goal: '新的一年，我們保證會效率倍增，系統滿意度直上 100%！',
      toasted: false,
    },
    {
      id: 'dept-sales',
      icon: '📈',
      name: '業務及財務部門',
      title: '最賺錢',
      intro: '報告邱先生、林先生與總經理！我們是最賺錢的業務財務大聯盟！',
      goal: '新的一年，我們保證會業績長紅、獲利新高，總營收強勢突破年度新高！',
      toasted: false,
    },
  ]
}

function getDefaultDanceTeams() {
  return [
    { id: 'team-1', name: '第 1 組・希望萌芽隊', members: '4～6 人', song: '熱舞串燒', creativity: 36, teamwork: 37, passion: 18, eggs: 12 },
    { id: 'team-2', name: '第 2 組・冷卻超頻隊', members: '4～6 人', song: '動感金曲', creativity: 34, teamwork: 35, passion: 19, eggs: 15 },
    { id: 'team-3', name: '第 3 組・良率滿分隊', members: '4～6 人', song: '爆笑反串', creativity: 38, teamwork: 34, passion: 17, eggs: 10 },
    { id: 'team-4', name: '第 4 組・業務長紅隊', members: '4～6 人', song: '派對電音', creativity: 32, teamwork: 33, passion: 16, eggs: 8 },
    { id: 'team-5', name: '第 5 組・暖心守護隊', members: '4～6 人', song: '活力唱跳', creativity: 31, teamwork: 32, passion: 16, eggs: 7 },
  ]
}

function loadInitialState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (raw) {
      const parsed = JSON.parse(raw)
      return {
        eventTitle: parsed.eventTitle || '🌱 2027 GUCHII 尾牙盛典・種下希望種子',
        employees: Array.isArray(parsed.employees) && parsed.employees.length > 0 ? parsed.employees : generateMock120Employees(),
        prizes: Array.isArray(parsed.prizes) && parsed.prizes.length > 0 ? parsed.prizes : getDefaultPrizes(),
        lotteryRecords: Array.isArray(parsed.lotteryRecords) ? parsed.lotteryRecords : [],
        decibelTiers: Array.isArray(parsed.decibelTiers) && parsed.decibelTiers.length === 5 ? parsed.decibelTiers : getDefaultDecibelTiers(),
        decibelRecords: Array.isArray(parsed.decibelRecords) ? parsed.decibelRecords : [],
        tables: Array.isArray(parsed.tables) && parsed.tables.length > 0 ? parsed.tables : generateDefaultTables(12),
        tableDrawRecords: Array.isArray(parsed.tableDrawRecords) ? parsed.tableDrawRecords : [],
        tableDrawCount: Number(parsed.tableDrawCount) || 1,
        oathDepts: Array.isArray(parsed.oathDepts) && parsed.oathDepts.length > 0 ? parsed.oathDepts : getDefaultOathDepts(),
        danceTeams: Array.isArray(parsed.danceTeams) && parsed.danceTeams.length > 0 ? parsed.danceTeams : getDefaultDanceTeams(),
        danceAwardRecords: Array.isArray(parsed.danceAwardRecords) ? parsed.danceAwardRecords : [],
      }
    }
  } catch {
    // ignore corrupt storage
  }
  return {
    eventTitle: '🌱 2027 GUCHII 尾牙盛典・種下希望種子',
    employees: generateMock120Employees(),
    prizes: getDefaultPrizes(),
    lotteryRecords: [],
    decibelTiers: getDefaultDecibelTiers(),
    decibelRecords: [],
    tables: generateDefaultTables(12),
    tableDrawRecords: [],
    tableDrawCount: 1,
    oathDepts: getDefaultOathDepts(),
    danceTeams: getDefaultDanceTeams(),
    danceAwardRecords: [],
  }
}

const initial = loadInitialState()

const state = reactive({
  eventTitle: initial.eventTitle,
  employees: initial.employees,
  prizes: initial.prizes,
  lotteryRecords: initial.lotteryRecords,
  decibelTiers: initial.decibelTiers,
  decibelRecords: initial.decibelRecords,
  tables: initial.tables,
  tableDrawRecords: initial.tableDrawRecords,
  tableDrawCount: initial.tableDrawCount,
  oathDepts: initial.oathDepts,
  danceTeams: initial.danceTeams,
  danceAwardRecords: initial.danceAwardRecords,
})

const pendingDecibelTarget = ref(null)

// Session-only map for batch uploaded local audio files (ObjectURL)
const localAudioMap = reactive({})
const toasts = ref([])

function addToast(message, type = 'info') {
  const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`
  toasts.value.push({ id, message, type })
  setTimeout(() => {
    toasts.value = toasts.value.filter((t) => t.id !== id)
  }, 3400)
}

audioEngine.setToastHandler(addToast)

watch(
  () => ({
    eventTitle: state.eventTitle,
    employees: state.employees,
    prizes: state.prizes,
    lotteryRecords: state.lotteryRecords,
    decibelTiers: state.decibelTiers,
    decibelRecords: state.decibelRecords,
    tables: state.tables,
    tableDrawRecords: state.tableDrawRecords,
    tableDrawCount: state.tableDrawCount,
    oathDepts: state.oathDepts,
    danceTeams: state.danceTeams,
    danceAwardRecords: state.danceAwardRecords,
  }),
  (val) => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(val))
    } catch {
      // ignore quota errors
    }
  },
  { deep: true }
)

export function usePartyStore() {
  const wonEmployeeIds = computed(() => {
    return new Set(state.lotteryRecords.map((r) => r.empId))
  })

  const eligibleEmployees = computed(() => {
    return state.employees.filter((e) => !wonEmployeeIds.value.has(e.id))
  })

  const drawnTableIds = computed(() => {
    return new Set(state.tableDrawRecords.map((r) => r.tableId))
  })

  const eligibleTables = computed(() => {
    return state.tables.filter((t) => !drawnTableIds.value.has(t.id))
  })

  const totalCashAwarded = computed(() => {
    const lotteryCash = state.lotteryRecords
      .filter((r) => r.status === '已領取')
      .reduce((sum, r) => sum + (Number(r.cashValue) || 0), 0)
    const decibelCash = state.decibelRecords
      .filter((r) => r.status === '已領取')
      .reduce((sum, r) => sum + (Number(r.cashValue) || 0), 0)
    const danceCash = state.danceAwardRecords
      .filter((r) => r.status === '已領取')
      .reduce((sum, r) => sum + (Number(r.cashValue) || 0), 0)
    return lotteryCash + decibelCash + danceCash
  })

  const allUnifiedRecords = computed(() => {
    const lot = state.lotteryRecords.map((r) => ({
      ...r,
      detailMetric: r.prizeName,
      rewardDisplay: r.rewardLabel,
    }))
    const dec = state.decibelRecords.map((r) => ({
      ...r,
      detailMetric: `${r.peakDb.toFixed(1)} dB（${r.tierLabel}・${r.headcount || 1}人）`,
      rewardDisplay:
        r.headcount > 1
          ? `每人 $${(r.perPersonCash || 0).toLocaleString()} × ${r.headcount}人 = NT$ ${r.cashValue.toLocaleString()}`
          : `現金 NT$ ${r.cashValue.toLocaleString()}`,
    }))
    const dance = state.danceAwardRecords.map((r) => ({
      ...r,
      detailMetric: r.rankLabel,
      rewardDisplay: `現金 NT$ ${r.cashValue.toLocaleString()}`,
    }))
    return [...lot, ...dec, ...dance].sort((a, b) => b.timestampNum - a.timestampNum)
  })

  function findEmployeeById(empId) {
    return state.employees.find((e) => e.id.toUpperCase() === String(empId).toUpperCase())
  }

  function playEmployeeMusic(empOrId) {
    const emp = typeof empOrId === 'string' ? findEmployeeById(empOrId) : empOrId
    if (!emp) return
    const customUrl = localAudioMap[emp.id.toUpperCase()] || null
    audioEngine.playEmployeeTheme(emp, customUrl)
  }

  function hasLocalAudioBound(empId) {
    return Boolean(localAudioMap[String(empId).toUpperCase()])
  }

  function bindLocalAudioFiles(fileList) {
    let matchedCount = 0
    const files = Array.from(fileList || [])
    files.forEach((file) => {
      const baseName = file.name.replace(/\.[^/.]+$/, '').trim().toUpperCase()
      const matchedEmp = state.employees.find(
        (e) =>
          e.id.toUpperCase() === baseName ||
          (e.musicFile && e.musicFile.replace(/\.[^/.]+$/, '').trim().toUpperCase() === baseName)
      )
      if (matchedEmp) {
        const key = matchedEmp.id.toUpperCase()
        if (localAudioMap[key]) {
          URL.revokeObjectURL(localAudioMap[key])
        }
        localAudioMap[key] = URL.createObjectURL(file)
        matchedCount++
      }
    })
    addToast(`已成功配對並綁定 ${matchedCount} 個本機專屬音檔（共選擇 ${files.length} 個檔案）`, matchedCount > 0 ? 'success' : 'warning')
    return matchedCount
  }

  function importEmployeesFromText(rawText) {
    const lines = rawText
      .split(/\r?\n/)
      .map((l) => l.trim())
      .filter(Boolean)

    const parsed = []
    for (const line of lines) {
      // Support comma or tab separated
      const cols = line.split(/[,\t]+/).map((c) => c.trim())
      if (cols.length < 3) continue
      const [id, dept, name, musicFile] = cols
      if (!id || id === '工號') continue
      parsed.push({
        id,
        dept,
        name,
        musicFile: musicFile || `${id}.mp3`,
      })
    }

    if (parsed.length === 0) {
      addToast('未能解析任何有效員工資料，請確認格式為：工號, 部門, 姓名', 'warning')
      return 0
    }

    state.employees = parsed
    addToast(`成功匯入 ${parsed.length} 筆員工名單`, 'success')
    return parsed.length
  }

  function loadMock120Employees() {
    state.employees = generateMock120Employees()
    addToast('已一鍵載入 120 筆測試名單（A001～A120）', 'success')
  }

  function getPrizeRemainingQuota(prizeId) {
    const prize = state.prizes.find((p) => p.id === prizeId)
    if (!prize) return 0
    const claimed = state.lotteryRecords.filter((r) => r.prizeId === prizeId && r.status === '已領取').length
    return Math.max(0, prize.totalQuota - claimed)
  }

  function addBonusPrize({ name, reward, cashValue, totalQuota }) {
    const newPrize = {
      id: `bonus-${Date.now()}`,
      name: name.startsWith('⚡') ? name : `⚡ ${name}`,
      reward: reward || `現金 NT$ ${Number(cashValue || 0).toLocaleString()}`,
      cashValue: Number(cashValue) || 0,
      totalQuota: Math.max(1, Number(totalQuota) || 1),
      drawCount: 1,
    }
    state.prizes.unshift(newPrize)
    addToast(`已新增現場加碼獎項：${newPrize.name}`, 'success')
    return newPrize
  }

  function recordLotteryWinners(prize, winners) {
    const now = new Date()
    const timeStr = now.toLocaleTimeString('zh-TW', { hour12: false })
    const newRecs = winners.map((emp) => ({
      id: `lot-${Date.now()}-${emp.id}-${Math.random().toString(36).slice(2, 5)}`,
      source: '幸運大抽籤',
      empId: emp.id,
      dept: emp.dept,
      name: emp.name,
      prizeId: prize.id,
      prizeName: prize.name,
      rewardLabel: prize.reward,
      cashValue: Number(prize.cashValue) || 0,
      status: '已領取',
      timestamp: timeStr,
      timestampNum: Date.now(),
    }))
    state.lotteryRecords.unshift(...newRecs)
    return newRecs
  }

  function forfeitLotteryRecord(recordId) {
    const rec = state.lotteryRecords.find((r) => r.id === recordId)
    if (rec) {
      rec.status = '棄權'
      addToast(`已標記 ${rec.empId} ${rec.name} 為棄權，該名額已釋出`, 'warning')
    }
  }

  function recordDecibelChallenge(emp, peakDb, headcount = 1) {
    const sortedTiers = [...state.decibelTiers].sort((a, b) => b.minDb - a.minDb)
    const matched = sortedTiers.find((t) => peakDb >= t.minDb) || {
      minDb: 0,
      cashValue: 0,
      label: '再接再厲',
    }
    const perPerson = Number(matched.cashValue) || 0
    const count = Math.max(1, Number(headcount) || 1)
    const now = new Date()
    const record = {
      id: `dec-${Date.now()}-${emp.id}`,
      source: '大聲公換現金',
      empId: emp.id,
      dept: emp.dept,
      name: emp.name,
      peakDb: Number(peakDb.toFixed(1)),
      tierLabel: matched.label,
      perPersonCash: perPerson,
      headcount: count,
      cashValue: perPerson * count,
      status: '已領取',
      timestamp: now.toLocaleTimeString('zh-TW', { hour12: false }),
      timestampNum: Date.now(),
    }
    state.decibelRecords.unshift(record)
    return record
  }

  function recordWishWallBonus({ empId, dept, name, wishText, cashValue }) {
    const now = new Date()
    const amount = Math.max(0, Number(cashValue) || 0)
    const rec = {
      id: `wish-${Date.now()}`,
      source: '希望牆心願加碼',
      empId: empId || 'WISH',
      dept: dept || '希望牆心願卡',
      name: name || '幸運同仁',
      prizeId: 'wish-wall',
      prizeName: `🌱 心願加碼：${wishText || '希望成真'}`,
      rewardLabel: `現金 NT$ ${amount.toLocaleString()}`,
      cashValue: amount,
      status: '已領取',
      timestamp: now.toLocaleTimeString('zh-TW', { hour12: false }),
      timestampNum: Date.now(),
    }
    state.lotteryRecords.unshift(rec)
    addToast(`已記錄希望牆加碼：${rec.name} 獲得 NT$ ${amount.toLocaleString()}`, 'success')
    return rec
  }

  function settleDanceAwards(rankedTeams) {
    const now = new Date()
    const timeStr = now.toLocaleTimeString('zh-TW', { hour12: false })
    const rewardMap = [
      { rank: '🥇 歌舞爭霸冠軍（＋家崎之光錦旗）', cash: 15000 },
      { rank: '🥈 歌舞爭霸亞軍', cash: 8000 },
      { rank: '🥉 歌舞爭霸季軍', cash: 5000 },
    ]
    state.danceAwardRecords = rankedTeams.map((team, idx) => {
      const cfg = rewardMap[idx] || { rank: '🎖️ 勇氣熱情特別紅包', cash: 1000 }
      return {
        id: `dance-${Date.now()}-${idx}`,
        source: '繁花綻放歌舞賽',
        empId: `D0${idx + 1}`,
        dept: team.members || '表演隊伍',
        name: team.name,
        rankLabel: `${cfg.rank}（總分 ${team.totalScore}）`,
        cashValue: cfg.cash,
        status: '已領取',
        timestamp: timeStr,
        timestampNum: Date.now() - idx,
      }
    })
    addToast('已結算歌舞爭霸賽名次與獎金，並同步寫入核銷總表！', 'success')
  }

  function resetLotteryProgress() {
    state.lotteryRecords = []
    addToast('已重置所有抽籤紀錄', 'info')
  }

  function recordTableDraw(tables) {
    const now = new Date()
    const timeStr = now.toLocaleTimeString('zh-TW', { hour12: false })
    const newRecs = tables.map((t) => ({
      id: `tbl-${Date.now()}-${t.id}-${Math.random().toString(36).slice(2, 5)}`,
      tableId: t.id,
      tableName: t.name,
      dept: t.dept || '上台伴舞桌次',
      status: '已抽中',
      timestamp: timeStr,
      timestampNum: Date.now(),
    }))
    state.tableDrawRecords.unshift(...newRecs)
    return newRecs
  }

  function forfeitTableDrawRecord(recordId) {
    const rec = state.tableDrawRecords.find((r) => r.id === recordId)
    if (rec) {
      rec.status = '棄權'
      addToast(`已標記 ${rec.tableName} 為棄權`, 'warning')
    }
  }

  function resetTableDraws() {
    state.tableDrawRecords = []
    addToast('已重置桌次上台伴舞抽籤紀錄', 'info')
  }

  function updateTableCount(count) {
    const n = Math.max(1, Math.min(60, Number(count) || 12))
    state.tables = generateDefaultTables(n)
    addToast(`已更新伴舞總桌數為 ${n} 桌`, 'success')
  }

  function setPendingDecibelTarget(target) {
    pendingDecibelTarget.value = target
  }

  function resetAllData() {
    localStorage.removeItem(STORAGE_KEY)
    state.eventTitle = '🌱 2027 GUCHII 尾牙盛典・種下希望種子'
    state.employees = generateMock120Employees()
    state.prizes = getDefaultPrizes()
    state.lotteryRecords = []
    state.decibelTiers = getDefaultDecibelTiers()
    state.decibelRecords = []
    state.tables = generateDefaultTables(12)
    state.tableDrawRecords = []
    state.tableDrawCount = 1
    state.oathDepts = getDefaultOathDepts()
    state.danceTeams = getDefaultDanceTeams()
    state.danceAwardRecords = []
    addToast('已重置所有活動資料至初始狀態', 'info')
  }

  function exportFinanceCSV() {
    const headers = ['來源活動', '工號', '部門', '姓名', '獎項名稱 / 最高分貝數', '獲得獎品或現金金額', '狀態', '得獎時間']
    const escapeCsv = (val) => {
      const str = String(val ?? '')
      if (/[",\n]/.test(str)) {
        return `"${str.replace(/"/g, '""')}"`
      }
      return str
    }

    const rows = allUnifiedRecords.value.map((r) =>
      [
        r.source,
        r.empId,
        r.dept,
        r.name,
        r.detailMetric,
        r.rewardDisplay,
        r.status,
        r.timestamp,
      ]
        .map(escapeCsv)
        .join(',')
    )

    const csvContent = '\uFEFF' + [headers.join(','), ...rows].join('\r\n')
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' })
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    const dateTag = new Date().toISOString().slice(0, 10)
    link.href = url
    link.download = `尾牙財務核銷報表_${dateTag}.csv`
    document.body.appendChild(link)
    link.click()
    document.body.removeChild(link)
    URL.revokeObjectURL(url)
    addToast('已匯出含 UTF-8 BOM 的財務核銷 CSV 報表', 'success')
  }

  return {
    state,
    toasts,
    addToast,
    wonEmployeeIds,
    eligibleEmployees,
    drawnTableIds,
    eligibleTables,
    pendingDecibelTarget,
    setPendingDecibelTarget,
    recordTableDraw,
    forfeitTableDrawRecord,
    resetTableDraws,
    updateTableCount,
    totalCashAwarded,
    allUnifiedRecords,
    findEmployeeById,
    playEmployeeMusic,
    hasLocalAudioBound,
    bindLocalAudioFiles,
    importEmployeesFromText,
    loadMock120Employees,
    getPrizeRemainingQuota,
    addBonusPrize,
    recordLotteryWinners,
    forfeitLotteryRecord,
    recordDecibelChallenge,
    recordWishWallBonus,
    settleDanceAwards,
    resetLotteryProgress,
    resetAllData,
    exportFinanceCSV,
  }
}
