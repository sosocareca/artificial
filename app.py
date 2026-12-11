from flask import Flask, request, jsonify
from flask_cors import CORS
import pandas as pd
import numpy as np
from sklearn.linear_model import LinearRegression
from sklearn.metrics import r2_score

app = Flask(__name__)
CORS(app)

# 1. Base histórica baseada na tabela do projeto + registros históricos semanais
dados_historicos = [
    # Registros originais do trabalho
    {"dia": "segunda", "hora": 8,  "salas": 10, "tempo": 6, "temp": 30, "equip": 35, "consumo": 235.56},
    {"dia": "terca",   "hora": 8,  "salas": 12, "tempo": 6, "temp": 30, "equip": 40, "consumo": 270.25},
    {"dia": "quarta",  "hora": 8,  "salas": 8,  "tempo": 5, "temp": 30, "equip": 28, "consumo": 157.04},
    {"dia": "quinta",  "hora": 8,  "salas": 11, "tempo": 6, "temp": 30, "equip": 37, "consumo": 249.80},
    {"dia": "sexta",   "hora": 8,  "salas": 9,  "tempo": 4, "temp": 30, "equip": 30, "consumo": 135.12},
    # Histórico complementar (manhã, tarde e noite com variações de temperatura e uso)
    {"dia": "segunda", "hora": 14, "salas": 12, "tempo": 5, "temp": 34, "equip": 42, "consumo": 248.90},
    {"dia": "terca",   "hora": 14, "salas": 14, "tempo": 6, "temp": 35, "equip": 48, "consumo": 335.40},
    {"dia": "quarta",  "hora": 14, "salas": 6,  "tempo": 4, "temp": 31, "equip": 18, "consumo": 84.50},
    {"dia": "quinta",  "hora": 14, "salas": 13, "tempo": 5, "temp": 33, "equip": 44, "consumo": 258.10},
    {"dia": "sexta",   "hora": 14, "salas": 10, "tempo": 4, "temp": 32, "equip": 34, "consumo": 162.30},
    {"dia": "segunda", "hora": 19, "salas": 7,  "tempo": 3, "temp": 27, "equip": 22, "consumo": 72.40},
    {"dia": "terca",   "hora": 19, "salas": 8,  "tempo": 3, "temp": 28, "equip": 25, "consumo": 84.10},
    {"dia": "quarta",  "hora": 19, "salas": 6,  "tempo": 3, "temp": 26, "equip": 20, "consumo": 63.80},
    {"dia": "quinta",  "hora": 19, "salas": 8,  "tempo": 4, "temp": 27, "equip": 26, "consumo": 112.50},
    {"dia": "sexta",   "hora": 19, "salas": 5,  "tempo": 3, "temp": 26, "equip": 16, "consumo": 51.20},
    {"dia": "sabado",  "hora": 9,  "salas": 4,  "tempo": 4, "temp": 29, "equip": 12, "consumo": 52.00},
    {"dia": "domingo", "hora": 9,  "salas": 1,  "tempo": 2, "temp": 28, "equip": 3,  "consumo": 8.40},
]

df = pd.DataFrame(dados_historicos)

# Mapa numérico para o dia da semana
mapa_dias = {
    "segunda": 1, "terca": 2, "quarta": 3,
    "quinta": 4, "sexta": 5, "sabado": 6, "domingo": 7
}

def preparar_features(dataframe):
    X = pd.DataFrame()
    X["dia_num"] = dataframe["dia"].map(mapa_dias).fillna(3)
    X["hora"] = dataframe["hora"]
    X["salas"] = dataframe["salas"]
    X["tempo"] = dataframe["tempo"]
    X["temp"] = dataframe["temp"]
    X["equip"] = dataframe["equip"]
    # Termo de interação (equipamentos x tempo) ajuda a regressão linear a capturar gasto acumulado
    X["equip_x_tempo"] = dataframe["equip"] * dataframe["tempo"]
    return X

X_treino = preparar_features(df)
y_treino = df["consumo"]

# 2. Treinamento do modelo de Regressão Linear (Scikit-learn)
modelo_regressao = LinearRegression()
modelo_regressao.fit(X_treino, y_treino)
precisao_r2 = round(r2_score(y_treino, modelo_regressao.predict(X_treino)) * 100, 1)

# Identificação de horário de maior consumo histórico
media_por_hora = df.groupby("hora")["consumo"].mean()
hora_pico = int(media_por_hora.idxmax())


@app.route("/prever", methods=["POST"])
def prever():
    dados = request.get_json()

    dia = dados.get("dia", "quarta")
    hora = float(dados.get("hora", 14.0))
    salas = int(dados.get("salas", 6))
    tempo = float(dados.get("tempo", 4))
    temp = float(dados.get("temp", 31))
    equip = int(dados.get("equip", 18))

    entrada = pd.DataFrame([{
        "dia": dia,
        "hora": hora,
        "salas": salas,
        "tempo": tempo,
        "temp": temp,
        "equip": equip
    }])

    X_novo = preparar_features(entrada)
    consumo_previsto = max(1.0, float(modelo_regressao.predict(X_novo)[0]))

    # Detecção de possíveis desperdícios (equipamentos por sala e temperatura)
    media_equip_sala = equip / max(1, salas)
    alerta_desperdicio = None
    if media_equip_sala > 4.2:
        alerta_desperdicio = f"Possível desperdício: média alta de {media_equip_sala:.1f} aparelhos por sala."
    elif temp >= 32 and tempo >= 5:
        alerta_desperdicio = "Risco de sobrecarga térmica: uso prolongado com temperatura acima de 32°C."

    return jsonify({
        "consumo_kwh": round(consumo_previsto, 2),
        "r2_modelo": precisao_r2,
        "horario_pico_historico": f"{hora_pico:02d}:00",
        "alerta_desperdicio": alerta_desperdicio
    })


if __name__ == "__main__":
    print(f"Modelo de Regressão treinado com sucesso! Precisão R²: {precisao_r2}%")
    app.run(host="127.0.0.1", port=5000, debug=True)
