import { computed, reactive, ref, watch } from 'vue'
import { audioEngine } from '../utils/audioEngine'

const STORAGE_KEY = 'year_end_party_console_v1'

const DEPARTMENTS = ['研發一部', '研發二部', '產品設計部', '業務發展部', '行銷公關部', '營運管理部', '人資財務部', '數據科學部']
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
    { minDb: 115, cashValue: 10000, label: '🔥 震碎屋頂王者' },
    { minDb: 105, cashValue: 6000, label: '⚡ 音浪爆表戰神' },
    { minDb: 95, cashValue: 3000, label: '💥 氣貫長虹高手' },
    { minDb: 85, cashValue: 1500, label: '📢 熱血沸騰勇者' },
    { minDb: 70, cashValue: 500, label: '🎤 勇氣參加獎' },
  ]
}

function loadInitialState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (raw) {
      const parsed = JSON.parse(raw)
      return {
        eventTitle: parsed.eventTitle || '2026 年度盛典・幸運與熱血之夜',
        employees: Array.isArray(parsed.employees) && parsed.employees.length > 0 ? parsed.employees : generateMock120Employees(),
        prizes: Array.isArray(parsed.prizes) && parsed.prizes.length > 0 ? parsed.prizes : getDefaultPrizes(),
        lotteryRecords: Array.isArray(parsed.lotteryRecords) ? parsed.lotteryRecords : [],
        decibelTiers: Array.isArray(parsed.decibelTiers) && parsed.decibelTiers.length === 5 ? parsed.decibelTiers : getDefaultDecibelTiers(),
        decibelRecords: Array.isArray(parsed.decibelRecords) ? parsed.decibelRecords : [],
      }
    }
  } catch {
    // ignore corrupt storage
  }
  return {
    eventTitle: '2026 年度盛典・幸運與熱血之夜',
    employees: generateMock120Employees(),
    prizes: getDefaultPrizes(),
    lotteryRecords: [],
    decibelTiers: getDefaultDecibelTiers(),
    decibelRecords: [],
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
})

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

  const totalCashAwarded = computed(() => {
    const lotteryCash = state.lotteryRecords
      .filter((r) => r.status === '已領取')
      .reduce((sum, r) => sum + (Number(r.cashValue) || 0), 0)
    const decibelCash = state.decibelRecords
      .filter((r) => r.status === '已領取')
      .reduce((sum, r) => sum + (Number(r.cashValue) || 0), 0)
    return lotteryCash + decibelCash
  })

  const allUnifiedRecords = computed(() => {
    const lot = state.lotteryRecords.map((r) => ({
      ...r,
      detailMetric: r.prizeName,
      rewardDisplay: r.rewardLabel,
    }))
    const dec = state.decibelRecords.map((r) => ({
      ...r,
      detailMetric: `${r.peakDb.toFixed(1)} dB（${r.tierLabel}）`,
      rewardDisplay: `現金 NT$ ${r.cashValue.toLocaleString()}`,
    }))
    return [...lot, ...dec].sort((a, b) => b.timestampNum - a.timestampNum)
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

  function recordDecibelChallenge(emp, peakDb) {
    const sortedTiers = [...state.decibelTiers].sort((a, b) => b.minDb - a.minDb)
    const matched = sortedTiers.find((t) => peakDb >= t.minDb) || {
      minDb: 0,
      cashValue: 0,
      label: '再接再厲',
    }
    const now = new Date()
    const record = {
      id: `dec-${Date.now()}-${emp.id}`,
      source: '大聲公換現金',
      empId: emp.id,
      dept: emp.dept,
      name: emp.name,
      peakDb: Number(peakDb.toFixed(1)),
      tierLabel: matched.label,
      cashValue: Number(matched.cashValue) || 0,
      status: '已領取',
      timestamp: now.toLocaleTimeString('zh-TW', { hour12: false }),
      timestampNum: Date.now(),
    }
    state.decibelRecords.unshift(record)
    return record
  }

  function resetLotteryProgress() {
    state.lotteryRecords = []
    addToast('已重置所有抽籤紀錄', 'info')
  }

  function resetAllData() {
    localStorage.removeItem(STORAGE_KEY)
    state.eventTitle = '2026 年度盛典・幸運與熱血之夜'
    state.employees = generateMock120Employees()
    state.prizes = getDefaultPrizes()
    state.lotteryRecords = []
    state.decibelTiers = getDefaultDecibelTiers()
    state.decibelRecords = []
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
    resetLotteryProgress,
    resetAllData,
    exportFinanceCSV,
  }
}
