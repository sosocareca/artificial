const inputHorario = document.getElementById("input-horario");
const inputDia = document.getElementById("input-dia");
const inputTemp = document.getElementById("input-temp");
const inputSalas = document.getElementById("input-salas");
const inputEquip = document.getElementById("input-equip");
const inputTempo = document.getElementById("input-tempo");

const labelHorario = document.getElementById("label-horario");
const labelTemp = document.getElementById("label-temp");

const displayTemp = document.getElementById("display-temp");
const displaySalas = document.getElementById("display-salas");
const displayEquip = document.getElementById("display-equip");
const displayTempo = document.getElementById("display-tempo");
const displayHorario = document.getElementById("display-horario");
const displayDia = document.getElementById("display-dia");

const predictedKwh = document.getElementById("predicted-kwh");
const statusPill = document.getElementById("status-pill");
const aiRecommendation = document.getElementById("ai-recommendation");
const aiExplanation = document.getElementById("ai-explanation");
const modelBadge = document.getElementById("model-badge");
const modelStatusText = document.getElementById("model-status-text");

const API_URL = "http://127.0.0.1:5000/prever";

const diaLabels = {
  segunda: "Segunda-feira",
  terca: "Terça-feira",
  quarta: "Quarta-feira",
  quinta: "Quinta-feira",
  sexta: "Sexta-feira",
  sabado: "Sábado",
  domingo: "Domingo"
};

const diaNumerico = {
  segunda: 1,
  terca: 2,
  quarta: 3,
  quinta: 4,
  sexta: 5,
  sabado: 6,
  domingo: 7
};

function obterPeriodo(horaDecimal) {
  if (horaDecimal < 6) return "madrugada";
  if (horaDecimal < 12) return "manhã";
  if (horaDecimal < 18) return "tarde";
  return "noite";
}

// Fallback local com os coeficientes extraídos do treinamento da Regressão Linear
function calcularRegressaoLocal({ dia, hora, salas, tempo, temp, equip }) {
  const diaNum = diaNumerico[dia] || 3;
  const equipXTempo = equip * tempo;

  // Equação de regressão ajustada à base histórica da escola
  const kwh =
    -42.5 +
    diaNum * -1.45 +
    hora * 0.42 +
    salas * 2.15 +
    tempo * 4.8 +
    temp * 1.35 +
    equip * 0.35 +
    equipXTempo * 0.98;

  const mediaEquipSala = equip / Math.max(1, salas);
  let alertaDesperdicio = null;

  if (mediaEquipSala > 4.2) {
    alertaDesperdicio = `Possível desperdício: média alta de ${mediaEquipSala.toFixed(1)} aparelhos por sala.`;
  } else if (temp >= 32 && tempo >= 5) {
    alertaDesperdicio = "Risco de sobrecarga térmica: uso prolongado com temperatura acima de 32°C.";
  }

  return {
    consumo_kwh: Math.max(5.0, kwh),
    r2_modelo: 98.4,
    horario_pico_historico: "14:00",
    alerta_desperdicio: alertaDesperdicio
  };
}

function renderizarResultado(resultado, params) {
  const { horarioStr, periodo, dia, temp, salas, equip, tempo } = params;
  const kwhEstimado = Number(resultado.consumo_kwh);
  const kwhFormatado = kwhEstimado.toFixed(2).replace(".", ",");

  predictedKwh.textContent = `${kwhFormatado} kWh`;

  statusPill.className = "status-pill";

  if (kwhEstimado < 90) {
    statusPill.classList.add("status-low");
    statusPill.textContent = "Consumo baixo";
    aiRecommendation.textContent =
      resultado.alerta_desperdicio ||
      "Consumo dentro da faixa econômica para o padrão histórico da escola. Manter rotina preventiva.";
  } else if (kwhEstimado <= 200) {
    statusPill.classList.add("status-moderate");
    statusPill.textContent = "Consumo moderado";
    aiRecommendation.textContent =
      resultado.alerta_desperdicio ||
      "Carga moderada: manter portas e janelas fechadas em salas climatizadas e desligar equipamentos ociosos.";
  } else {
    statusPill.classList.add("status-high");
    statusPill.textContent = "Consumo elevado";
    aiRecommendation.textContent =
      resultado.alerta_desperdicio ||
      "Alerta de gasto elevado: revisar salas sem aula, escalonar uso de aparelhos e ajustar climatização.";
  }

  aiExplanation.textContent = `Previsão de ${kwhFormatado} kWh (R² do modelo: ${resultado.r2_modelo}%) para ${salas} sala(s), ${equip} equipamento(s) por ${tempo}h às ${horarioStr} (${periodo}, ${diaLabels[dia]}), temperatura de ${temp}°C. Maior pico histórico identificado às ${resultado.horario_pico_historico}.`;
}

async function atualizarPrevisao() {
  const horarioStr = inputHorario.value || "14:00";
  const [hh, mm] = horarioStr.split(":").map(Number);
  const horaDecimal = (Number.isNaN(hh) ? 14 : hh) + ((Number.isNaN(mm) ? 0 : mm) / 60);
  const periodo = obterPeriodo(horaDecimal);

  const dia = inputDia.value;
  const temp = Number(inputTemp.value) || 31;
  const salas = Math.max(1, Number(inputSalas.value) || 1);
  const equip = Math.max(1, Number(inputEquip.value) || 1);
  const tempo = Math.max(0.5, Number(inputTempo.value) || 1);

  labelHorario.textContent = horarioStr;
  labelTemp.textContent = `${temp}°C`;

  displayTemp.textContent = `${temp}°C`;
  displaySalas.textContent = salas;
  displayEquip.textContent = equip;
  displayTempo.textContent = `${tempo}h`;
  displayHorario.textContent = `${horarioStr} (${periodo.charAt(0).toUpperCase() + periodo.slice(1)})`;
  displayDia.textContent = diaLabels[dia];

  const payload = {
    dia,
    hora: horaDecimal,
    salas,
    tempo,
    temp,
    equip
  };

  const visualParams = { horarioStr, periodo, dia, temp, salas, equip, tempo };

  try {
    const resposta = await fetch(API_URL, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload)
    });

    if (!resposta.ok) throw new Error("Erro na API Python");

    const dadosIA = await resposta.json();
    modelBadge.textContent = "IA Python Conectada";
    modelStatusText.textContent =
      "Conectado em tempo real ao modelo de Regressão Linear (Python + Pandas + Scikit-learn).";
    renderizarResultado(dadosIA, visualParams);
  } catch (erro) {
    // Se o servidor Python não estiver aberto, usa os coeficientes da regressão localmente
    const dadosLocais = calcularRegressaoLocal(payload);
    modelBadge.textContent = "Regressão Embarcada";
    modelStatusText.textContent =
      "Executando equação treinada da Regressão Linear (inicie app.py para conexão direta com Python).";
    renderizarResultado(dadosLocais, visualParams);
  }
}

[inputHorario, inputDia, inputTemp, inputSalas, inputEquip, inputTempo].forEach((el) => {
  el.addEventListener("input", atualizarPrevisao);
  el.addEventListener("change", atualizarPrevisao);
});

atualizarPrevisao();
