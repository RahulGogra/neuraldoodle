import type { HistoryPoint } from "@/lib/nn/useTraining";
import { LineChart, type Series } from "./lineChart";

const TRAIN_COLOR = "#00809D";
const TEST_COLOR = "#C2571A";
const percent = (value: number) => `${Number((value * 100).toFixed(1))}%`;

export const TrainingCharts = ({ history, hasTest }: { history: HistoryPoint[]; hasTest: boolean }) => {
    const x = history.map((point) => point.epochs);
    const series = (metric: "loss" | "accuracy"): Series[] => [
        {
            name: "Training images",
            color: TRAIN_COLOR,
            values: history.map((point) => point.train[metric]),
        },
        ...(hasTest
            ? [
                  {
                      name: "New images",
                      color: TEST_COLOR,
                      values: history.map((point) => point.test?.[metric] ?? 0),
                  },
              ]
            : []),
    ];
    const loss = series("loss");
    const highest = Math.max(0.5, ...loss.flatMap((s) => s.values).filter(Number.isFinite));
    const shared = { x, xLabel: "Passes through the training images" };

    return (
        <>
            <div className="grid gap-8 md:grid-cols-2">
                <LineChart
                    {...shared}
                    title="Accuracy"
                    series={series("accuracy")}
                    yMax={1}
                    format={percent}
                />
                <LineChart
                    {...shared}
                    title="Loss (lower is better)"
                    series={loss}
                    yMax={Math.ceil(highest / 0.4) * 0.4}
                    format={(value) => value.toFixed(2)}
                />
            </div>
            {history.length > 0 && (
                <details className="mt-4 text-sm text-gray-700">
                    <summary className="cursor-pointer">Show as a table</summary>
                    <div className="mt-2 max-h-60 overflow-auto">
                        <table className="w-full text-right tabular-nums">
                            <thead>
                                <tr>
                                    <th scope="col">Passes</th>
                                    <th scope="col">Training accuracy</th>
                                    <th scope="col">Training loss</th>
                                    {hasTest && <th scope="col">New-image accuracy</th>}
                                    {hasTest && <th scope="col">New-image loss</th>}
                                </tr>
                            </thead>
                            <tbody>
                                {history.map(({ epochs, train, test }) => (
                                    <tr key={epochs}>
                                        <td>{epochs.toFixed(1)}</td>
                                        <td>{percent(train.accuracy)}</td>
                                        <td>{train.loss.toFixed(3)}</td>
                                        {test && <td>{percent(test.accuracy)}</td>}
                                        {test && <td>{test.loss.toFixed(3)}</td>}
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                </details>
            )}
        </>
    );
};
