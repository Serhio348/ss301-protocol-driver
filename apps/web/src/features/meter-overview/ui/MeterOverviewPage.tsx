import { Card } from "../../../shared/ui/Card";
import { useMeterOverview } from "../model/useMeterOverview";
import { MeterTabs, type MeterTabId } from "../../navigation/meter-tabs/MeterTabs";
import { useState } from "react";

function f2(value: number | undefined) {
  if (value === undefined) return "-";
  return value.toFixed(2);
}

export function MeterOverviewPage() {
  const [activeTab, setActiveTab] = useState<MeterTabId>("main");
  const [selectedChartMetric, setSelectedChartMetric] = useState<
    | "activeTotalKw"
    | "activePhaseAKw"
    | "activePhaseBKw"
    | "activePhaseCKw"
    | "reactiveTotalKvar"
    | "reactivePhaseAKvar"
    | "reactivePhaseBKvar"
    | "reactivePhaseCKvar"
  >("activeTotalKw");
  const { info, basic, instant, mainStatus, chartHistory, loading, error, statusText, updatedAt, reload } =
    useMeterOverview();

  const selectedSeries = chartHistory[selectedChartMetric] ?? [];
  const selectedUnit = selectedChartMetric.includes("reactive") ? "квар" : "кВт";

  const historyPath = (() => {
    if (selectedSeries.length < 2) return "";
    const max = Math.max(...selectedSeries, 1);
    const min = Math.min(...selectedSeries, 0);
    const span = Math.max(max - min, 0.001);
    return selectedSeries
      .map((value, idx) => {
        const x = (idx / (selectedSeries.length - 1)) * 100;
        const y = 100 - ((value - min) / span) * 100;
        return `${x},${y}`;
      })
      .join(" ");
  })();

  const renderTabContent = () => {
    if (activeTab === "main") {
      return (
        <section className="grid grid--main-layout">
          <Card title="Текущие параметры электросчетчика">
            <div className="main-head-meta">
              <div>
                <span>Квадрант</span>
                <strong>{mainStatus?.quadrantCode ?? "-"}</strong>
              </div>
              <div>
                <span>Тариф</span>
                <strong>{mainStatus?.tariffCode ?? "-"}</strong>
              </div>
              <div>
                <span>Дата и время</span>
                <strong>{mainStatus?.meterDateTime ?? "-"}</strong>
              </div>
              <div>
                <span>Сезон</span>
                <strong>{mainStatus?.seasonCode ?? "-"}</strong>
              </div>
              <div>
                <span>Ресурс батареи</span>
                <strong>{mainStatus?.batteryLevelCode ?? "-"}</strong>
              </div>
            </div>

            <table className="main-table">
              <thead>
                <tr>
                  <th>Параметр</th>
                  <th>U</th>
                  <th>I</th>
                  <th>P</th>
                  <th>Q</th>
                  <th>Коэф. мощ.</th>
                  <th>Частота</th>
                </tr>
              </thead>
              <tbody>
                <tr>
                  <td>Фаза A</td>
                  <td>{f2(instant?.voltageV.phaseA)}</td>
                  <td>{f2(instant?.currentA.phaseA)}</td>
                  <td>{f2(instant?.activePowerW.phaseA)}</td>
                  <td>{f2(instant?.reactivePowerVar.phaseA)}</td>
                  <td>{f2(instant?.powerFactor.phaseA)}</td>
                  <td rowSpan={3}>{f2(instant?.frequencyHz)}</td>
                </tr>
                <tr>
                  <td>Фаза B</td>
                  <td>{f2(instant?.voltageV.phaseB)}</td>
                  <td>{f2(instant?.currentA.phaseB)}</td>
                  <td>{f2(instant?.activePowerW.phaseB)}</td>
                  <td>{f2(instant?.reactivePowerVar.phaseB)}</td>
                  <td>{f2(instant?.powerFactor.phaseB)}</td>
                </tr>
                <tr>
                  <td>Фаза C</td>
                  <td>{f2(instant?.voltageV.phaseC)}</td>
                  <td>{f2(instant?.currentA.phaseC)}</td>
                  <td>{f2(instant?.activePowerW.phaseC)}</td>
                  <td>{f2(instant?.reactivePowerVar.phaseC)}</td>
                  <td>{f2(instant?.powerFactor.phaseC)}</td>
                </tr>
                <tr>
                  <td>I n / Сумма P,Q</td>
                  <td>-</td>
                  <td>-</td>
                  <td>{f2(instant?.activePowerW.total)}</td>
                  <td>{f2(instant?.reactivePowerVar.total)}</td>
                  <td>-</td>
                  <td>-</td>
                </tr>
              </tbody>
            </table>
          </Card>

          <Card title="График мощности PΣ">
            <div className="chart-wrap">
              <div className="chart-toolbar">
                <label className="chart-toolbar__label" htmlFor="chart-metric-select">
                  Параметр:
                </label>
                <select
                  id="chart-metric-select"
                  className="chart-toolbar__select"
                  value={selectedChartMetric}
                  onChange={(event) =>
                    setSelectedChartMetric(
                      event.target.value as
                        | "activeTotalKw"
                        | "activePhaseAKw"
                        | "activePhaseBKw"
                        | "activePhaseCKw"
                        | "reactiveTotalKvar"
                        | "reactivePhaseAKvar"
                        | "reactivePhaseBKvar"
                        | "reactivePhaseCKvar",
                    )
                  }
                >
                  <option value="activeTotalKw">Мощность активная суммарная</option>
                  <option value="activePhaseAKw">Мощность активная фаза A</option>
                  <option value="activePhaseBKw">Мощность активная фаза B</option>
                  <option value="activePhaseCKw">Мощность активная фаза C</option>
                  <option value="reactiveTotalKvar">Мощность реактивная суммарная</option>
                  <option value="reactivePhaseAKvar">Мощность реактивная фаза A</option>
                  <option value="reactivePhaseBKvar">Мощность реактивная фаза B</option>
                  <option value="reactivePhaseCKvar">Мощность реактивная фаза C</option>
                </select>
              </div>
              <svg viewBox="0 0 100 100" className="line-chart" preserveAspectRatio="none">
                <polyline className="line-chart__path" points={historyPath} />
              </svg>
              <div className="chart-meta">
                <span>
                  Текущее: {f2(selectedSeries[selectedSeries.length - 1] ?? 0)} {selectedUnit}
                </span>
                <span>Последние {selectedSeries.length} точек</span>
              </div>
            </div>
          </Card>
        </section>
      );
    }

    if (activeTab === "energy") {
      return (
        <section className="grid grid--details">
          <Card title="Энергия (накопленная)">
            <div className="kv-table">
              <div>
                <span>E+</span>
                <strong>{f2(basic?.energy.ePlus)} кВтч</strong>
              </div>
              <div>
                <span>E-</span>
                <strong>{f2(basic?.energy.eMinus)} кВтч</strong>
              </div>
              <div>
                <span>R+</span>
                <strong>{f2(basic?.energy.rPlus)} кварч</strong>
              </div>
              <div>
                <span>R-</span>
                <strong>{f2(basic?.energy.rMinus)} кварч</strong>
              </div>
            </div>
          </Card>
        </section>
      );
    }

    if (activeTab === "power") {
      return (
        <section className="grid grid--summary">
          <Card title="Активная мощность" subtitle="Текущие значения">
            <div className="kv-table">
              <div>
                <span>P* </span>
                <strong>{f2(instant?.activePowerW.total)} Вт</strong>
              </div>
              <div>
                <span>Pa / Pb / Pc</span>
                <strong>
                  {f2(instant?.activePowerW.phaseA)} / {f2(instant?.activePowerW.phaseB)} /{" "}
                  {f2(instant?.activePowerW.phaseC)}
                </strong>
              </div>
            </div>
          </Card>

          <Card title="Реактивная мощность" subtitle="Текущие значения">
            <div className="kv-table">
              <div>
                <span>Q*</span>
                <strong>{f2(instant?.reactivePowerVar.total)} вар</strong>
              </div>
              <div>
                <span>Qa / Qb / Qc</span>
                <strong>
                  {f2(instant?.reactivePowerVar.phaseA)} / {f2(instant?.reactivePowerVar.phaseB)} /{" "}
                  {f2(instant?.reactivePowerVar.phaseC)}
                </strong>
              </div>
            </div>
          </Card>

          <Card title="U / I / cosφ" subtitle="По фазам">
            <div className="kv-table">
              <div>
                <span>Ua / Ub / Uc</span>
                <strong>
                  {f2(instant?.voltageV.phaseA)} / {f2(instant?.voltageV.phaseB)} / {f2(instant?.voltageV.phaseC)} В
                </strong>
              </div>
              <div>
                <span>Ia / Ib / Ic</span>
                <strong>
                  {f2(instant?.currentA.phaseA)} / {f2(instant?.currentA.phaseB)} / {f2(instant?.currentA.phaseC)} А
                </strong>
              </div>
              <div>
                <span>cosφa / cosφb / cosφc</span>
                <strong>
                  {f2(instant?.powerFactor.phaseA)} / {f2(instant?.powerFactor.phaseB)} /{" "}
                  {f2(instant?.powerFactor.phaseC)}
                </strong>
              </div>
            </div>
          </Card>
        </section>
      );
    }

    return (
      <section className="grid grid--details">
        <Card
          title="Раздел в разработке"
          subtitle="Структура вкладок уже подготовлена под сервисную логику"
        >
          <p className="placeholder-text">
            Вкладка «{activeTab}» пока показывает заглушку. Реализуем после согласования
            бизнес-функций этого раздела.
          </p>
        </Card>
      </section>
    );
  };

  return (
    <main className="content">
      <header className="topbar">
        <h1 className="topbar__title">Счетчик СС-301</h1>
        <div className="topbar__actions">
          <span className={`status-chip status-chip--${error ? "error" : "ok"}`}>
            {statusText}
          </span>
          <button className="refresh-btn" type="button" onClick={() => void reload()}>
            Обновить
          </button>
        </div>
      </header>

      <section className="connection-bar">
        <span className="connection-pill">
          Подключение: <strong>RS485</strong>
        </span>
        <span className="connection-pill">
          Адрес: <strong>{basic?.meterAddress ?? "-"}</strong>
        </span>
        <span className="connection-pill">
          Порт:{" "}
          <strong>
            {info
              ? `${info.portConfig.baudRate}/${info.portConfig.dataBits}${
                  info.portConfig.parity === 0 ? "N" : info.portConfig.parity === 1 ? "O" : "E"
                }${info.portConfig.stopBits}`
              : "-"}
          </strong>
        </span>
        <span className="connection-pill">
          Тип: <strong>{info?.deviceType ?? "-"}</strong>
        </span>
      </section>

      <MeterTabs activeTab={activeTab} onChange={setActiveTab} />
      {renderTabContent()}

      <footer className="footer-note">
        {loading ? "Загрузка..." : error ? `Ошибка: ${error}` : `Обновлено: ${updatedAt ?? "-"}`}
      </footer>
    </main>
  );
}
