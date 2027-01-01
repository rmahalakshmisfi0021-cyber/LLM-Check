import java.util.Scanner;

public class Addition {

    public static int add(int a, int b) {
        return a + b;
    }

    public static void main(String[] args) {
        try (Scanner scanner = new Scanner(System.in)) {
            System.out.print("Enter first number: ");
            int first = scanner.nextInt();

            System.out.print("Enter second number: ");
            int second = scanner.nextInt();

            System.out.println("Sum: " + add(first, second));
        }
    }
}
