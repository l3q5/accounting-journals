import React, { Component } from "react";
import PropTypes from "prop-types";
import { connect } from "react-redux";
import * as utils from "../utils";

class BalanceOutput extends Component {
  render() {
    if (!this.props.userInput.format) {
      return null;
    }

    return (
      <div className="output">
        <p>
          Total Debit: {this.props.totalDebit} Total Credit:{" "}
          {this.props.totalCredit}
          <br />
          Balance from account {this.props.userInput.startAccount ||
            "*"} to {this.props.userInput.endAccount || "*"} from period{" "}
          {utils.dateToString(this.props.userInput.startPeriod)} to{" "}
          {utils.dateToString(this.props.userInput.endPeriod)}
        </p>
        {this.props.userInput.format === "CSV" ? (
          <pre>{utils.toCSV(this.props.balance)}</pre>
        ) : null}
        {this.props.userInput.format === "HTML" ? (
          <table className="table">
            <thead>
              <tr>
                <th>ACCOUNT</th>
                <th>DESCRIPTION</th>
                <th>DEBIT</th>
                <th>CREDIT</th>
                <th>BALANCE</th>
              </tr>
            </thead>
            <tbody>
              {this.props.balance.map((entry, i) => (
                <tr key={i}>
                  <th scope="row">{entry.ACCOUNT}</th>
                  <td>{entry.DESCRIPTION}</td>
                  <td>{entry.DEBIT}</td>
                  <td>{entry.CREDIT}</td>
                  <td>{entry.BALANCE}</td>
                </tr>
              ))}
            </tbody>
          </table>
        ) : null}
      </div>
    );
  }
}

BalanceOutput.propTypes = {
  balance: PropTypes.arrayOf(
    PropTypes.shape({
      ACCOUNT: PropTypes.number.isRequired,
      DESCRIPTION: PropTypes.string.isRequired,
      DEBIT: PropTypes.number.isRequired,
      CREDIT: PropTypes.number.isRequired,
      BALANCE: PropTypes.number.isRequired,
    }),
  ).isRequired,
  totalCredit: PropTypes.number.isRequired,
  totalDebit: PropTypes.number.isRequired,
  userInput: PropTypes.shape({
    startAccount: PropTypes.number,
    endAccount: PropTypes.number,
    startPeriod: PropTypes.date,
    endPeriod: PropTypes.date,
    format: PropTypes.string,
  }).isRequired,
};

export default connect((state) => {
  let balance = [];
  const { journalEntries, accounts, userInput } = state;

  if (userInput.format && accounts.length && journalEntries.length) {
    const startAccount = isNaN(userInput.startAccount)
      ? Math.min(...accounts.map((a) => a.ACCOUNT))
      : userInput.startAccount;
    const endAccount = isNaN(userInput.endAccount)
      ? Math.max(...accounts.map((a) => a.ACCOUNT))
      : userInput.endAccount;

    const startPeriod = isNaN(userInput.startPeriod.valueOf())
      ? new Date(Math.min(...journalEntries.map((j) => j.PERIOD)))
      : userInput.startPeriod;
    const endPeriod = isNaN(userInput.endPeriod.valueOf())
      ? new Date(Math.max(...journalEntries.map((j) => j.PERIOD)))
      : userInput.endPeriod;

    const relevantJournal = journalEntries.filter(
      (entry) => entry.PERIOD >= startPeriod && entry.PERIOD <= endPeriod,
    );

    const transactions = relevantJournal.reduce((acc, entry) => {
      acc[entry.ACCOUNT] = acc[entry.ACCOUNT] || { DEBIT: 0, CREDIT: 0 };
      acc[entry.ACCOUNT].DEBIT += entry.DEBIT;
      acc[entry.ACCOUNT].CREDIT += entry.CREDIT;
      return acc;
    }, {});

    balance = accounts
      .filter(
        (acc) =>
          acc.ACCOUNT >= startAccount &&
          acc.ACCOUNT <= endAccount &&
          transactions[acc.ACCOUNT],
      )
      .map((account) => {
        const { DEBIT, CREDIT } = transactions[account.ACCOUNT];
        return {
          ACCOUNT: account.ACCOUNT,
          DESCRIPTION: account.LABEL,
          DEBIT,
          CREDIT,
          BALANCE: DEBIT - CREDIT,
        };
      });
  }

  const totalCredit = balance.reduce((acc, entry) => acc + entry.CREDIT, 0);
  const totalDebit = balance.reduce((acc, entry) => acc + entry.DEBIT, 0);

  return {
    balance,
    totalCredit,
    totalDebit,
    userInput: state.userInput,
  };
})(BalanceOutput);
