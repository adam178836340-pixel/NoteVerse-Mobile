export const openDatabase = jest.fn(() => ({
  transaction: jest.fn((callback) => {
    callback({
      executeSql: jest.fn((sql, params, success) => {
        if (success) success(null, { rows: { _array: [], length: 0 } });
      }),
    });
  }),
  readTransaction: jest.fn((callback) => {
    callback({
      executeSql: jest.fn((sql, params, success) => {
        if (success) success(null, { rows: { _array: [], length: 0 } });
      }),
    });
  }),
}));
