module.exports = (sequelize, DataTypes) => sequelize.define('AuditLog', {
  user_id: { type: DataTypes.INTEGER, allowNull: true },
  user_name: { type: DataTypes.STRING(255), allowNull: true },
  user_role: { type: DataTypes.STRING(40), allowNull: true },
  action: { type: DataTypes.STRING(80), allowNull: false },
  module: { type: DataTypes.STRING(80), allowNull: false },
  description: { type: DataTypes.TEXT, allowNull: false },
  status: { type: DataTypes.STRING(40), allowNull: false, defaultValue: 'success' },
  metadata: { type: DataTypes.JSON, allowNull: true }
}, {
  tableName: 'audit_logs',
  timestamps: true,
  createdAt: 'created_at',
  updatedAt: false,
  underscored: true,
  indexes: [
    { fields: ['created_at'] },
    { fields: ['user_id', 'created_at'] },
    { fields: ['module', 'created_at'] }
  ]
});
