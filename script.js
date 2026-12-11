const inputHorario = document.getElementById("input-horario");
const inputDia = document.getElementById("input-dia");
const inputTemp = document.getElementById("input-temp");
const inputSalas = document.getElementById("input-salas");
const inputEquip = document.getElementById("input-equip");
const inputTempo = document.getElementById("input-tempo");
const inputConsumoReal = document.getElementById("input-consumo-real");

const btnTreinar = document.getElementById("btn-treinar");
const btnResetar = document.getElementById("btn-resetar");
const trainFeedback = document.getElementById("train-feedback");
const datasetCount = document.getElementById("dataset-count");
const modelBadge = document.getElementById("model-badge");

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

// Base histórica inicial da escola
const baseInicial = [
  { dia: "segunda", hora: 8,  salas: 10, tempo: 6, temp: 30, equip: 35, consumo: 235.56 },
  { dia: "terca",   hora: 8,  salas: 12, tempo: 6, temp: 30, equip: 40, consumo: 270.25 },
  { dia: "quarta",  hora: 8,  salas: 8,  tempo: 5, temp: 30, equip: 28, consumo: 157.04 },
  { dia: "quinta",  hora: 8,  salas: 11, tempo: 6, temp: 30, equip: 37, consumo: 249.80 },
  { dia: "sexta",   hora: 8,  salas: 9,  tempo: 4, temp: 30, equip: 30, consumo: 135.12 },
  { dia: "segunda", hora: 14, salas: 12, tempo: 5, temp: 34, equip: 42, consumo: 248.90 },
  { dia: "terca",   hora: 14, salas: 14, tempo: 6, temp: 35, equip: 48, consumo: 335.40 },
  { dia: "quarta",  hora: 14, salas: 6,  tempo: 4, temp: 31, equip: 18, consumo: 84.50  },
  { dia: "quinta",  hora: 14, salas: 13, tempo: 5, temp: 33, equip: 44, consumo: 258.10 },
  { dia: "sexta",   hora: 14, salas: 10, tempo: 4, temp: 32, equip: 34, consumo: 162.30 },
  { dia: "segunda", hora: 19, salas: 7,  tempo: 3, temp: 27, equip: 22, consumo: 72.40  },
  { dia: "terca",   hora: 19, salas: 8,  tempo: 3, temp: 28, equip: 25, consumo: 84.10  },
  { dia: "quarta",  hora: 19, salas: 6,  tempo: 3, temp: 26, equip: 20, consumo: 63.80  },
  { dia: "quinta",  hora: 19, salas: 8,  tempo: 4, temp: 27, equip: 26, consumo: 112.50 },
  { dia: "sexta",   hora: 19, salas: 5,  tempo: 3, temp: 26, equip: 16, consumo: 51.20  },
  { dia: "sabado",  hora: 9,  salas: 4,  tempo: 4, temp: 29, equip: 12, consumo: 52.00  },
  { dia: "domingo", hora: 9,  salas: 1,  tempo: 2, temp: 28, equip: 3,  consumo: 8.40   }
];

let baseHistorica = [...baseInicial];

function extrairFeatures(item) {
  return [
    1,
    diaNumerico[item.dia] || 3,
    item.hora,
    item.salas,
    item.tempo,
    item.temp,
    item.equip,
    item.equip * item.tempo
  ];
}

// Treinamento da Regressão Linear Múltipla por Mínimos Quadrados (Gauss-Jordan)
function treinarRegressaoLinear(dados) {
  const X = dados.map(extrairFeatures);
  const y = dados.map((d) => d.consumo);
  const numFeatures = X[0].length;

  const xtx = Array.from({ length: numFeatures }, () => Array(numFeatures).fill(0));
  const xty = Array(numFeatures).fill(0);

  for (let i = 0; i < X.length; i++) {
    for (let j = 0; j < numFeatures; j++) {
      xty[j] += X[i][j] * y[i];
      for (let k = 0; k < numFeatures; k++) {
        xtx[j][k] += X[i][j] * X[i][k];
      }
    }
  }

  for (let j = 1; j < numFeatures; j++) {
    xtx[j][j] += 1e-4;
  }

  const aug = xtx.map((linha, idx) => [...linha, xty[idx]]);

  for (let col = 0; col < numFeatures; col++) {
    let pivotRow = col;
    for (let row = col + 1; row < numFeatures; row++) {
      if (Math.abs(aug[row][col]) > Math.abs(aug[pivotRow][col])) {
        pivotRow = row;
      }
    }
    [aug[col], aug[pivotRow]] = [aug[pivotRow], aug[col]];

    const pivot = aug[col][col] || 1e-9;
    for (let j = col; j <= numFeatures; j++) {
      aug[col][j] /= pivot;
    }

    for (let row = 0; row < numFeatures; row++) {
      if (row !== col) {
        const fator = aug[row][col];
        for (let j = col; j <= numFeatures; j++) {
          aug[row][j] -= fator * aug[col][j];
        }
      }
    }
  }

  return aug.map((linha) => linha[numFeatures]);
}

function obterHorarioPico() {
  const porHora = {};
  baseHistorica.forEach((item) => {
    const horaInt = Math.floor(item.hora);
    if (!porHora[horaInt]) porHora[horaInt] = [];
    porHora[horaInt].push(item.consumo);
  });

  let melhorHora = 14;
  let maiorMedia = -Infinity;

  Object.entries(porHora).forEach(([hora, valores]) => {
    const media = valores.reduce((a, b) => a + b, 0) / valores.length;
    if (media > maiorMedia) {
      maiorMedia = media;
      melhorHora = Number(hora);
    }
  });

  return `${String(melhorHora).padStart(2, "0")}:00`;
}

let pesosModelo = treinarRegressaoLinear(baseHistorica);
let horarioPicoHistorico = obterHorarioPico();

function preverComModelo(params) {
  const features = extrairFeatures(params);
  let soma = 0;
  for (let i = 0; i < pesosModelo.length; i++) {
    soma += features[i] * pesosModelo[i];
  }
  return Math.max(2.0, soma);
}

function obterPeriodo(horaDecimal) {
  if (horaDecimal < 6) return "madrugada";
  if (horaDecimal < 12) return "manhã";
  if (horaDecimal < 18) return "tarde";
  return "noite";
}

function lerInputsAtuais() {
  const horarioStr = inputHorario.value || "14:00";
  const [hh, mm] = horarioStr.split(":").map(Number);
  const horaDecimal = (Number.isNaN(hh) ? 14 : hh) + ((Number.isNaN(mm) ? 0 : mm) / 60);

  return {
    horarioStr,
    horaDecimal,
    periodo: obterPeriodo(horaDecimal),
    dia: inputDia.value,
    temp: Number(inputTemp.value) || 31,
    salas: Math.max(1, Number(inputSalas.value) || 1),
    equip: Math.max(1, Number(inputEquip.value) || 1),
    tempo: Math.max(0.5, Number(inputTempo.value) || 1)
  };
}

function atualizarPrevisao() {
  const { horarioStr, horaDecimal, periodo, dia, temp, salas, equip, tempo } = lerInputsAtuais();

  labelHorario.textContent = horarioStr;
  labelTemp.textContent = `${temp}°C`;

  displayTemp.textContent = `${temp}°C`;
  displaySalas.textContent = salas;
  displayEquip.textContent = equip;
  displayTempo.textContent = `${tempo}h`;
  displayHorario.textContent = `${horarioStr} (${periodo.charAt(0).toUpperCase() + periodo.slice(1)})`;
  displayDia.textContent = diaLabels[dia];
  datasetCount.textContent = baseHistorica.length;

  const kwhEstimado = preverComModelo({
    dia,
    hora: horaDecimal,
    salas,
    tempo,
    temp,
    equip
  });

  const kwhFormatado = kwhEstimado.toFixed(2).replace(".", ",");
  predictedKwh.textContent = `${kwhFormatado} kWh`;

  const mediaEquipSala = equip / salas;
  let alertaDesperdicio = null;

  if (mediaEquipSala > 4.2) {
    alertaDesperdicio = `Possível desperdício: média elevada de ${mediaEquipSala.toFixed(1)} aparelhos por sala.`;
  } else if (temp >= 32 && tempo >= 5) {
    alertaDesperdicio = "Possível desperdício térmico: uso prolongado com temperatura acima de 32°C.";
  }

  statusPill.className = "status-pill";

  if (kwhEstimado < 90) {
    statusPill.classList.add("status-low");
    statusPill.textContent = "Consumo baixo";
    aiRecommendation.textContent =
      alertaDesperdicio ||
      "Consumo dentro da faixa econômica para o histórico escolar. Manter rotina preventiva.";
  } else if (kwhEstimado <= 200) {
    statusPill.classList.add("status-moderate");
    statusPill.textContent = "Consumo moderado";
    aiRecommendation.textContent =
      alertaDesperdicio ||
      "Carga moderada: manter portas/janelas fechadas em salas climatizadas e desligar equipamentos ociosos.";
  } else {
    statusPill.classList.add("status-high");
    statusPill.textContent = "Consumo elevado";
    aiRecommendation.textContent =
      alertaDesperdicio ||
      "Alerta de gasto elevado: revisar salas sem aula, escalonar uso de aparelhos e ajustar climatização.";
  }

  aiExplanation.textContent = `Estimativa de ${kwhFormatado} kWh pelo modelo de regressão para ${salas} sala(s), ${equip} equipamento(s) por ${tempo}h às ${horarioStr} (${periodo}, ${diaLabels[dia]}), temperatura de ${temp}°C. Maior pico histórico observado às ${horarioPicoHistorico}.`;
}

btnTreinar.addEventListener("click", () => {
  const consumoReal = Number(inputConsumoReal.value);

  if (!consumoReal || consumoReal <= 0) {
    trainFeedback.classList.add("error");
    trainFeedback.textContent = "Informe um valor válido de consumo real em kWh antes de treinar.";
    return;
  }

  const { dia, horaDecimal, salas, tempo, temp, equip, horarioStr } = lerInputsAtuais();

  baseHistorica.push({
    dia,
    hora: horaDecimal,
    salas,
    tempo,
    temp,
    equip,
    consumo: consumoReal
  });

  pesosModelo = treinarRegressaoLinear(baseHistorica);
  horarioPicoHistorico = obterHorarioPico();

  modelBadge.textContent = `IA Retreinada (${baseHistorica.length} dados)`;
  trainFeedback.classList.remove("error");
  trainFeedback.textContent = `Registro adicionado (${diaLabels[dia]}, ${horarioStr}, ${consumoReal.toFixed(2).replace(".", ",")} kWh). Os pesos da regressão foram recalculados!`;
  inputConsumoReal.value = "";

  atualizarPrevisao();
});

btnResetar.addEventListener("click", () => {
  baseHistorica = [...baseInicial];
  pesosModelo = treinarRegressaoLinear(baseHistorica);
  horarioPicoHistorico = obterHorarioPico();

  modelBadge.textContent = "Modelo de Regressão";
  trainFeedback.classList.remove("error");
  trainFeedback.textContent = "Base restaurada para os 17 registros históricos originais.";

  atualizarPrevisao();
});

[inputHorario, inputDia, inputTemp, inputSalas, inputEquip, inputTempo].forEach((el) => {
  el.addEventListener("input", atualizarPrevisao);
  el.addEventListener("change", atualizarPrevisao);
});

atualizarPrevisao();
