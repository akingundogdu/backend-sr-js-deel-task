const { Factory } = require('rosie');
const { Profile } = require('../../src/models');

describe('Rosie Factory Pattern Usage', () => {
  // Create a simple factory for demonstration
  const PersonFactory = new Factory()
    .sequence('id')
    .attr('firstName', 'John')
    .attr('lastName', 'Doe')
    .attr('age', 30);
  
  // Add a specialized factory method
  PersonFactory.senior = options => {
    return PersonFactory.build({
      age: 65,
      ...options
    });
  };

  it('creates objects with default values', () => {
    const person = PersonFactory.build();
    
    expect(person.firstName).toBe('John');
    expect(person.lastName).toBe('Doe');
    expect(person.age).toBe(30);
    expect(person.id).toBe(1); // First sequence value
  });

  it('allows overriding default values', () => {
    const person = PersonFactory.build({
      firstName: 'Jane',
      lastName: 'Smith'
    });
    
    expect(person.firstName).toBe('Jane');
    expect(person.lastName).toBe('Smith');
    expect(person.age).toBe(30); // Default value not overridden
    expect(person.id).toBe(2); // Next sequence value
  });

  it('sequences the id field', () => {
    const person1 = PersonFactory.build();
    const person2 = PersonFactory.build();
    const person3 = PersonFactory.build();
    
    expect(person1.id).toBe(3);
    expect(person2.id).toBe(4);
    expect(person3.id).toBe(5);
  });

  it('uses specialized factory methods', () => {
    const senior = PersonFactory.senior({
      firstName: 'Bob'
    });
    
    expect(senior.firstName).toBe('Bob');
    expect(senior.lastName).toBe('Doe'); // Default
    expect(senior.age).toBe(65); // From senior factory
  });

  it('creates multiple objects with different attributes', () => {
    const people = [
      PersonFactory.build({ firstName: 'Alice' }),
      PersonFactory.build({ firstName: 'Bob' }),
      PersonFactory.senior({ firstName: 'Carol' })
    ];
    
    expect(people).toHaveLength(3);
    expect(people[0].firstName).toBe('Alice');
    expect(people[1].firstName).toBe('Bob');
    expect(people[2].firstName).toBe('Carol');
    expect(people[2].age).toBe(65); // From senior factory
  });
}); 