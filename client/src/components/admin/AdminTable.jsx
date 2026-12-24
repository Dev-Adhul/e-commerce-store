function AdminTable({
  columns = [],
  rows,
  data,
  rowKey = "_id",
  emptyMessage = "No records found.",
  renderActions
}) {
  const tableRows = rows ?? data ?? [];

  return (
    <div className="admin-table-wrapper">
      <table className="admin-table">
        <thead>
          <tr>
            {columns.map((column, colIndex) => (
              <th key={column.key || column.header || column.label || colIndex}>
                {column.label || column.header}
              </th>
            ))}
            {renderActions && <th>Actions</th>}
          </tr>
        </thead>

        <tbody>
          {tableRows.length === 0 ? (
            <tr>
              <td
                colSpan={columns.length + (renderActions ? 1 : 0)}
                className="admin-table-empty"
              >
                {emptyMessage}
              </td>
            </tr>
          ) : (
            tableRows.map((row, index) => (
              <tr key={row[rowKey] || index}>
                {columns.map((column, colIndex) => (
                  <td key={column.key || column.header || column.label || colIndex}>
                    {column.render
                      ? column.render(row)
                      : row[column.key] ?? "—"}
                  </td>
                ))}

                {renderActions && (
                  <td className="admin-table-actions">
                    {renderActions(row)}
                  </td>
                )}
              </tr>
            ))
          )}
        </tbody>
      </table>
    </div>
  );
}

export default AdminTable;
