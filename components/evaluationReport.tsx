import type { Evaluation } from "@/lib/ml/evaluate";

export const EvaluationReport = ({ evaluation }: { evaluation: Evaluation | null }) => (
    <section className="rounded-lg border border-[#9ACBD0] bg-white p-5 shadow">
        <h2 className="text-xl font-semibold text-[#006A71]">Estimated accuracy</h2>
        {evaluation ? (
            <>
                <p className="mt-2 text-4xl font-bold text-[#006A71]">
                    {Math.round(evaluation.accuracy * 100)}%
                </p>
                <p className="mt-1 text-sm text-gray-600">
                    {evaluation.correct} of {evaluation.total} images were recognised
                    when each was tested against all the others.
                </p>
                <div className="mt-4 overflow-x-auto">
                    <table className="text-center text-sm text-gray-800">
                        <caption className="mb-2 text-left font-medium">
                            Rows are the real class, columns the predicted class.
                        </caption>
                        <thead>
                            <tr>
                                <td />
                                {evaluation.labels.map((label) => (
                                    <th key={label} scope="col" className="max-w-24 truncate px-3 py-2">
                                        {label}
                                    </th>
                                ))}
                            </tr>
                        </thead>
                        <tbody>
                            {evaluation.confusion.map((row, actual) => (
                                <tr key={evaluation.labels[actual]}>
                                    <th scope="row" className="max-w-24 truncate px-3 py-2 text-right">
                                        {evaluation.labels[actual]}
                                    </th>
                                    {row.map((count, predicted) => (
                                        <td
                                            key={predicted}
                                            className={`border border-white px-3 py-2 ${
                                                count === 0
                                                    ? "bg-gray-50 text-gray-500"
                                                    : actual === predicted
                                                    ? "bg-[#9ACBD0]"
                                                    : "bg-red-100 text-red-800"
                                            }`}
                                        >
                                            {count}
                                        </td>
                                    ))}
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            </>
        ) : (
            <p className="mt-2 text-sm text-gray-600">
                Add at least two images to every class and train again to get an estimate.
            </p>
        )}
    </section>
);
