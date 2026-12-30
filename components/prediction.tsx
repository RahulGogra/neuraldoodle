import type { Prediction } from "@/lib/ml/classifier";

export const Predictions = ({ predictions }: { predictions: Prediction[] }) => (
    <ul className="space-y-3">
        {predictions.map(({ label, confidence }) => {
            const percent = Math.round(confidence * 100);
            return (
                <li key={label}>
                    <div className="flex justify-between text-sm font-medium text-gray-800">
                        <span className="truncate">{label}</span>
                        <span>{percent}%</span>
                    </div>
                    <div className="mt-1 h-2 rounded-full bg-gray-200">
                        <div
                            className="h-2 rounded-full bg-[#48A6A7] transition-[width]"
                            style={{ width: `${percent}%` }}
                        />
                    </div>
                </li>
            );
        })}
    </ul>
);
