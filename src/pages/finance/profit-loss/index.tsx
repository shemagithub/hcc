import { Navigate } from "react-router";

/** @deprecated Use /finance/budget/profit-loss */
export default function ProfitLossRedirect() {
	return <Navigate to="/finance/budget/profit-loss" replace />;
}
