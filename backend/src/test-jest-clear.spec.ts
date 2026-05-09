describe('jest clearAllMocks', () => {
  it('should not reset mockResolvedValue', async () => {
    const mockFn = jest.fn().mockResolvedValue('initial');
    expect(await mockFn()).toBe('initial');

    mockFn.mockResolvedValue('changed');
    expect(await mockFn()).toBe('changed');

    jest.clearAllMocks();
    expect(await mockFn()).toBe('changed');
  });
});
